package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/dop251/goja"
)

/* LocalServer — loopback HTTP server + JSON persistence for the embedded app. */

type LocalServer struct {
	root    string
	dataDir string
	store   string
	baseURL string
	gate    sync.Mutex
}

func StartLocalServer(root, dataDir string) (string, error) {
	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		return "", err
	}
	h, err := NewLocalHandler(root, dataDir)
	if err != nil {
		return "", err
	}
	base := "http://" + ln.Addr().String()
	h.baseURL = base
	srv := &http.Server{Handler: h}
	go func() { _ = srv.Serve(ln) }()
	return base, nil
}

/* constructor shared by standalone listener + Wails AssetServer */
func NewLocalHandler(root, dataDir string) (*LocalServer, error) {
	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		return nil, err
	}
	store := filepath.Join(dataDir, "circuits.json")
	if _, err := os.Stat(store); os.IsNotExist(err) {
		_ = os.WriteFile(store, []byte("{}"), 0o644)
	}
	return &LocalServer{
		root:    root,
		dataDir: dataDir,
		store:   store,
	}, nil
}

func (h *LocalServer) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	setCors(w)
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}
	path := r.URL.Path
	if strings.HasPrefix(strings.ToLower(path), "/api/") {
		h.handleAPI(w, r, path)
		return
	}
	h.serveStatic(w, r, path)
}

/* ---------------- API ---------------- */
func (h *LocalServer) handleAPI(w http.ResponseWriter, r *http.Request, path string) {
	lower := strings.ToLower(path)

	if r.Method == http.MethodGet && lower == "/api/health" {
		sendJSON(w, http.StatusOK, map[string]interface{}{
			"ok": true, "name": "not-folk", "app": "wails", "time": time.Now().UTC().Format(time.RFC3339Nano),
		})
		return
	}

	if r.Method == http.MethodPost && lower == "/api/simulate" {
		h.simulate(w, r)
		return
	}

	if lower == "/api/circuits" || strings.HasPrefix(lower, "/api/circuits/") {
		h.circuits(w, r, path)
		return
	}

	sendJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
}

func (h *LocalServer) circuits(w http.ResponseWriter, r *http.Request, path string) {
	remainder := strings.TrimPrefix(path, "/api/circuits")
	remainder = strings.TrimPrefix(remainder, "/")

	if r.Method == http.MethodGet && remainder == "" {
		h.gate.Lock()
		store := h.readStore()
		h.gate.Unlock()
		names := make([]string, 0, len(store))
		for k := range store {
			names = append(names, k)
		}
		sort.Strings(names)
		sendJSON(w, http.StatusOK, map[string]interface{}{"circuits": names})
		return
	}

	if remainder == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "name required"})
		return
	}

	unescaped, err := url.QueryUnescape(remainder)
	if err != nil {
		unescaped = remainder
	}
	name := safeName(unescaped)
	if name == "" {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "name required"})
		return
	}

	switch r.Method {
	case http.MethodGet:
		h.gate.Lock()
		store := h.readStore()
		val, ok := store[name]
		h.gate.Unlock()
		if !ok {
			sendJSON(w, http.StatusNotFound, map[string]string{"error": "not found"})
			return
		}
		sendJSON(w, http.StatusOK, val)
	case http.MethodPost:
		body, err := io.ReadAll(io.LimitReader(r.Body, 8*1024*1024))
		if err != nil {
			sendJSON(w, http.StatusBadRequest, map[string]string{"error": "read error"})
			return
		}
		var raw map[string]interface{}
		if len(strings.TrimSpace(string(body))) == 0 {
			raw = map[string]interface{}{}
		} else if err := json.Unmarshal(body, &raw); err != nil {
			sendJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
			return
		}
		incoming := raw
		if c, ok := raw["circuit"].(map[string]interface{}); ok {
			incoming = c
		}
		record := map[string]interface{}{
			"name":      name,
			"savedAt":   time.Now().UTC().Format(time.RFC3339Nano),
			"components": incoming["components"],
			"wires":     incoming["wires"],
		}
		h.gate.Lock()
		store := h.readStore()
		store[name] = record
		err = h.writeStore(store)
		h.gate.Unlock()
		if err != nil {
			sendJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "name": name})
	case http.MethodDelete:
		h.gate.Lock()
		store := h.readStore()
		delete(store, name)
		_ = h.writeStore(store)
		h.gate.Unlock()
		sendJSON(w, http.StatusOK, map[string]bool{"ok": true})
	default:
		sendJSON(w, http.StatusMethodNotAllowed, map[string]string{"error": "method not allowed"})
	}
}

/* server-side evaluation with the SAME shared logic.js engine */
func (h *LocalServer) simulate(w http.ResponseWriter, r *http.Request) {
	body, _ := io.ReadAll(io.LimitReader(r.Body, 8*1024*1024))
	var raw map[string]interface{}
	if err := json.Unmarshal(body, &raw); err != nil {
		sendJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
		return
	}

	logicPath := filepath.Join(h.root, "logic.js")
	logicSrc, err := os.ReadFile(logicPath)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "logic.js not found"})
		return
	}

	components := raw["components"]
	if components == nil {
		components = []interface{}{}
	}
	wires := raw["wires"]
	if wires == nil {
		wires = []interface{}{}
	}

	vm := goja.New()
	if err := vm.Set("components", components); err != nil { /* ignore */ }
	if err := vm.Set("wires", wires); err != nil { /* ignore */ }

	if _, err := vm.RunString(string(logicSrc)); err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": "engine load: " + err.Error()})
		return
	}
	script := `(function(){ var comps = (components || []).slice(); var w = wires || []; ` +
		`var result = (Logic.stepCircuit) ? Logic.stepCircuit(comps, w) : Logic.evaluate({ components: comps, wires: w }); ` +
		`return { circuit: { components: comps, wires: w }, result: result }; })()`
	val, err := vm.RunString(script)
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	out, err := json.Marshal(val.Export())
	if err != nil {
		sendJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(http.StatusOK)
	_, _ = w.Write(out)
}

/* ---------------- persistence ---------------- */
func (h *LocalServer) readStore() map[string]interface{} {
	store := map[string]interface{}{}
	data, err := os.ReadFile(h.store)
	if err != nil {
		return store
	}
	_ = json.Unmarshal(data, &store)
	return store
}
func (h *LocalServer) writeStore(store map[string]interface{}) error {
	data, err := json.MarshalIndent(store, "", "  ")
	if err != nil {
		return err
	}
	tmp, err := os.CreateTemp(h.dataDir, "circuits-*.tmp")
	if err != nil {
		return err
	}
	tmpName := tmp.Name()
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		os.Remove(tmpName)
		return err
	}
	if err := tmp.Close(); err != nil {
		os.Remove(tmpName)
		return err
	}
	if err := os.Remove(h.store); err != nil && !os.IsNotExist(err) { /* ignore */ }
	if err := os.Rename(tmpName, h.store); err != nil {
		// windows rename over existing removed; retry copy
		if werr := os.WriteFile(h.store, data, 0o644); werr != nil {
			os.Remove(tmpName)
			return err
		}
		os.Remove(tmpName)
	}
	return nil
}

func safeName(name string) string {
	name = strings.TrimSpace(name)
	var b strings.Builder
	for _, ch := range name {
		if (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9') ||
			ch == ' ' || ch == '_' || ch == '-' || ch == '.' {
			b.WriteRune(ch)
		}
		if b.Len() >= 80 {
			break
		}
	}
	return b.String()
}

/* ---------------- static ---------------- */
func (h *LocalServer) serveStatic(w http.ResponseWriter, r *http.Request, path string) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}
	rel := path
	if rel == "/" {
		rel = "/index.html"
	}
	rel = strings.TrimPrefix(rel, "/")
	rel = filepath.FromSlash(rel)
	if unescaped, err := url.PathUnescape(rel); err == nil {
		rel = unescaped
	}

	rootFull, _ := filepath.Abs(h.root)
	full, _ := filepath.Abs(filepath.Join(rootFull, rel))
	rootWithSep := rootFull + string(os.PathSeparator)
	inRoot := strings.HasPrefix(strings.ToLower(full), strings.ToLower(rootWithSep)) || strings.EqualFold(full, rootFull)
	if !inRoot {
		w.WriteHeader(http.StatusForbidden)
		return
	}

	// inject API_BASE into the served index page BEFORE any app scripts run
	if strings.EqualFold(rel, "index.html") {
		data, err := os.ReadFile(full)
		if err != nil {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		injected := `<script>window.API_BASE = window.location.origin;</script>` + "\n" + `<script src="/logic.js"></script>`
		html := strings.Replace(string(data), `<script src="/logic.js"></script>`, injected, 1)
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		if r.Method != http.MethodHead {
			_, _ = io.WriteString(w, html)
		}
		return
	}

	data, err := os.ReadFile(full)
	if err != nil {
		w.WriteHeader(http.StatusNotFound)
		return
	}
	w.Header().Set("Content-Type", contentType(filepath.Ext(full)))
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("Content-Length", fmt.Sprintf("%d", len(data)))
	if r.Method != http.MethodHead {
		_, _ = w.Write(data)
	}
}

func contentType(ext string) string {
	switch strings.ToLower(ext) {
	case ".html":
		return "text/html; charset=utf-8"
	case ".css":
		return "text/css; charset=utf-8"
	case ".js":
		return "text/javascript; charset=utf-8"
	case ".json":
		return "application/json; charset=utf-8"
	case ".svg":
		return "image/svg+xml"
	case ".png":
		return "image/png"
	case ".jpg", ".jpeg":
		return "image/jpeg"
	case ".gif":
		return "image/gif"
	case ".ico":
		return "image/x-icon"
	case ".woff":
		return "font/woff"
	case ".woff2":
		return "font/woff2"
	case ".map":
		return "application/json; charset=utf-8"
	default:
		return "application/octet-stream"
	}
}

/* ---------------- helpers ---------------- */
func setCors(w http.ResponseWriter) {
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
}
func sendJSON(w http.ResponseWriter, code int, obj interface{}) {
	data, _ := json.Marshal(obj)
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Content-Length", fmt.Sprintf("%d", len(data)))
	w.WriteHeader(code)
	_, _ = w.Write(data)
}
