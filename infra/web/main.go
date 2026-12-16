// Serve two standalone Next.js builds behind one hosting port.
package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"os/exec"
	"os/signal"
	"strings"
	"syscall"
	"time"
)

func proxy(address string) *httputil.ReverseProxy {
	target, err := url.Parse(address)
	if err != nil {
		panic(err)
	}
	return &httputil.ReverseProxy{
		Rewrite: func(p *httputil.ProxyRequest) {
			p.SetURL(target)
			p.Out.Host = p.In.Host
			p.SetXForwarded()
		},
		ModifyResponse: func(r *http.Response) error {
			if location := r.Header.Get("Location"); location != "" {
				u, err := url.Parse(location)
				if err != nil {
					return err
				}
				if u.Hostname() == "127.0.0.1" || u.Hostname() == "localhost" {
					r.Header.Set("Location", u.RequestURI())
				}
			}
			return nil
		},
	}
}

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, os.Interrupt)
	defer stop()
	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}
	// The two Next.js apps use the API and never need the add-on credentials.
	if os.Getenv("DATABASE_URL") != "" || os.Getenv("REDIS_URL") != "" {
		checkCtx, cancel := context.WithTimeout(ctx, 15*time.Second)
		check := exec.CommandContext(checkCtx, "node", "readiness.cjs")
		check.Stdout = os.Stdout
		if err := check.Run(); err != nil {
			log.Print("HAQ_CHECK incomplete")
		}
		cancel()
		os.Unsetenv("DATABASE_URL")
		os.Unsetenv("REDIS_URL")
	}
	os.Unsetenv("GEOAPIFY_API_KEY")
	failed := make(chan error, 3)
	for name, internal := range map[string]string{"public": "3101", "admin": "3102"} {
		cmd := exec.CommandContext(ctx, "node", "server.js")
		cmd.Dir = name
		cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr
		cmd.Env = append(os.Environ(), "PORT="+internal, "HOSTNAME=127.0.0.1")
		if err := cmd.Start(); err != nil {
			return err
		}
		go func() { cmd.Wait(); failed <- errors.New(name + " server exited") }()
	}
	public := proxy("http://127.0.0.1:3101")
	admin := proxy("http://127.0.0.1:3102")
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/admin" && r.Method == http.MethodGet {
			if _, err := r.Cookie("__Host-tl_admin"); err != nil {
				http.Redirect(w, r, "/admin/login", http.StatusTemporaryRedirect)
				return
			}
		}
		if r.URL.Path == "/admin" || strings.HasPrefix(r.URL.Path, "/admin/") {
			admin.ServeHTTP(w, r)
			return
		}
		// Host-only admin cookies have Path=/ and must stay out of public handlers.
		r.Header.Del("Cookie")
		public.ServeHTTP(w, r)
	})
	server := http.Server{Addr: ":" + port, Handler: handler, ReadHeaderTimeout: 10 * time.Second}
	client := http.Client{Timeout: time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	ready := func(endpoint string) bool {
		res, err := client.Get(endpoint)
		if err != nil {
			return false
		}
		res.Body.Close()
		return res.StatusCode == 200
	}
	deadline := time.Now().Add(40 * time.Second)
	for !ready("http://127.0.0.1:3101/healthz") || !ready("http://127.0.0.1:3102/admin/healthz") {
		if time.Now().After(deadline) {
			return errors.New("web startup timed out")
		}
		select {
		case err := <-failed:
			return err
		case <-ctx.Done():
			return nil
		case <-time.After(250 * time.Millisecond):
		}
	}
	go func() { failed <- server.ListenAndServe() }()
	select {
	case err := <-failed:
		return err
	case <-ctx.Done():
		return server.Close()
	}
}
