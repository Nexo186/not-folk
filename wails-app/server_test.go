package main

import (
	"bytes"
	"encoding/json"
	"io"
	"net/http"
	"os"
	"testing"
)

func getJSON(t *testing.T, url string) map[string]interface{} {
	t.Helper()
	resp, err := http.Get(url)
	if err != nil {
		t.Fatalf("GET %s: %v", url, err)
	}
	defer resp.Body.Close()
	b, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != 200 {
		t.Fatalf("GET %s -> %d %s", url, resp.StatusCode, string(b))
	}
	var m map[string]interface{}
	if err := json.Unmarshal(b, &m); err != nil {
		t.Fatalf("GET %s json: %v body=%s", url, err, string(b))
	}
	return m
}

func TestServerAPIAndRendering(t *testing.T) {
	root, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	// repo checkout: wails-app/ -> repo/public
	repoPublic := root + string(os.PathSeparator) + ".." + string(os.PathSeparator) + "public"
	if _, err := os.Stat(repoPublic + string(os.PathSeparator) + "index.html"); err != nil {
		repoPublic = root + string(os.PathSeparator) + "frontend"
	}

	tmp := t.TempDir()
	base, err := StartLocalServer(repoPublic, tmp)
	if err != nil {
		t.Fatal(err)
	}

	// health
	h := getJSON(t, base+"/api/health")
	if h["ok"] != true {
		t.Fatalf("health %v", h)
	}

	// rendering + injection
	resp, _ := http.Get(base + "/index.html")
	b, _ := io.ReadAll(resp.Body)
	resp.Body.Close()
	html := string(b)
	if !bytes.Contains(b, []byte("NOT FOLK")) {
		t.Fatalf("index.html missing title; len=%d", len(html))
	}
	if !bytes.Contains(b, []byte("window.API_BASE = window.location.origin;")) {
		t.Fatalf("injection missing; head=%.300s", html)
	}
	if !bytes.Contains(b, []byte(`src="/app.js"`)) {
		t.Fatalf("app.js script tag missing")
	}
	resp2, _ := http.Get(base + "/app.js")
	body2, _ := io.ReadAll(resp2.Body)
	resp2.Body.Close()
	if len(body2) < 1000 {
		t.Fatalf("app.js too short")
	}

	// persistence round trip
	circuit := map[string]interface{}{
		"components": []interface{}{map[string]interface{}{"id": 1, "type": "input", "x": 0, "y": 0, "state": 1}},
		"wires":      []interface{}{},
	}
	buf, _ := json.Marshal(circuit)
	req, _ := http.NewRequest(http.MethodPost, base+"/api/circuits/SmokeTest", bytes.NewReader(buf))
	req.Header.Set("Content-Type", "application/json")
	resp3, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	resp3.Body.Close()

	list := getJSON(t, base+"/api/circuits")
	circuits := list["circuits"].([]interface{})
	found := false
	for _, n := range circuits {
		if n.(string) == "SmokeTest" {
			found = true
		}
	}
	if !found {
		t.Fatalf("saved circuit not listed: %v", circuits)
	}
	got := getJSON(t, base+"/api/circuits/SmokeTest")
	if got["name"] != "SmokeTest" {
		t.Fatalf("saved name %v", got["name"])
	}
	req4, _ := http.NewRequest(http.MethodDelete, base+"/api/circuits/SmokeTest", nil)
	resp4, _ := http.DefaultClient.Do(req4)
	resp4.Body.Close()

	// server-side evaluation with shared logic.js
	sim := map[string]interface{}{
		"components": []interface{}{
			map[string]interface{}{"id": 1, "type": "input", "x": 0, "y": 0, "state": 1},
			map[string]interface{}{"id": 2, "type": "input", "x": 0, "y": 100, "state": 1},
			map[string]interface{}{"id": 3, "type": "halfadder", "x": 200, "y": 0},
			map[string]interface{}{"id": 4, "type": "led", "x": 400, "y": 0},
			map[string]interface{}{"id": 5, "type": "led", "x": 400, "y": 100},
		},
		"wires": []interface{}{
			map[string]interface{}{"fc": 1, "fp": 0, "tc": 3, "tp": 0},
			map[string]interface{}{"fc": 2, "fp": 0, "tc": 3, "tp": 1},
			map[string]interface{}{"fc": 3, "fp": 0, "tc": 4, "tp": 0},
			map[string]interface{}{"fc": 3, "fp": 1, "tc": 5, "tp": 0},
		},
	}
	buf2, _ := json.Marshal(sim)
	req5, _ := http.NewRequest(http.MethodPost, base+"/api/simulate", bytes.NewReader(buf2))
	req5.Header.Set("Content-Type", "application/json")
	resp5, err := http.DefaultClient.Do(req5)
	if err != nil {
		t.Fatal(err)
	}
	b5, _ := io.ReadAll(resp5.Body)
	resp5.Body.Close()
	if resp5.StatusCode != 200 {
		t.Fatalf("simulate %d %s", resp5.StatusCode, string(b5))
	}
	var simResp struct {
		Result struct {
			Led map[string]int `json:"led"`
		} `json:"result"`
	}
	if err := json.Unmarshal(b5, &simResp); err != nil {
		t.Fatalf("simulate json %v body=%s", err, string(b5))
	}
	if simResp.Result.Led["4"] != 0 || simResp.Result.Led["5"] != 1 {
		t.Fatalf("halfadder 1+1 wrong led %+v", simResp.Result.Led)
	}
}
