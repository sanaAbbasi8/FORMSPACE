"""Run this file to start FORMSPACE 3D. Press Ctrl+C in the terminal to stop."""
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8000
URL = f"http://localhost:{PORT}/index.html"


class Handler(SimpleHTTPRequestHandler):
    # Some Windows setups report .js as plain text, which stops the 3D modules loading
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}


def main():
    handler = partial(Handler, directory=str(Path(__file__).resolve().parent))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    except OSError:
        print(f"Port {PORT} is already in use. Close the other terminal running this file, then try again.")
        return
    print(f"FORMSPACE 3D is running at {URL}\nKeep this terminal open. Press Ctrl+C to stop.")
    webbrowser.open(URL)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
