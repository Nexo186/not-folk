package main

import (
	"os"
	"path/filepath"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
)

func main() {
	app := NewApp()

	publicDir := findPublicDir()

	local := os.Getenv("LOCALAPPDATA")
	if local == "" {
		local, _ = os.UserCacheDir()
	}
	dataDir := filepath.Join(local, "NotFolk", "data")
	_ = os.MkdirAll(dataDir, 0o755)

	handler, err := NewLocalHandler(publicDir, dataDir)
	if err != nil {
		println("failed to init local server:", err.Error())
		return
	}

	err = wails.Run(&options.App{
		Title:            "NOT FOLK",
		Width:            1320,
		Height:           860,
		MinWidth:         800,
		MinHeight:        560,
		BackgroundColour: &options.RGBA{R: 5, G: 7, B: 13, A: 1},
		AssetServer: &assetserver.Options{
			Handler: handler,
		},
		OnStartup:  app.startup,
		OnShutdown: app.shutdown,
		Windows: &windows.Options{
			WebviewGpuIsDisabled: true,   // my app renders lightweight SVG; no GPU pipeline needed
		},
		Bind: []interface{}{
			app,
		},
	})
	if err != nil {
		println("Error:", err.Error())
	}
}

func findPublicDir() string {
	exe, _ := os.Executable()
	exeDir := filepath.Dir(exe)
	wd, _ := os.Getwd()
	candidates := []string{
		filepath.Join(exeDir, "public"),
		filepath.Join(exeDir, "..", "public"),
		filepath.Join(wd, "public"),
		filepath.Join(wd, "..", "public"),
		filepath.Join(wd, "frontend"),
		filepath.Join(exeDir, "frontend"),
	}
	for _, c := range candidates {
		if c == "" {
			continue
		}
		full, _ := filepath.Abs(c)
		if st, err := os.Stat(filepath.Join(full, "index.html")); err == nil && !st.IsDir() {
			return full
		}
	}
	return filepath.Join(exeDir, "public")
}
