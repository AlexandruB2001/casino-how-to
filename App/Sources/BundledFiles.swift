import WebKit

/// Serves the `web` folder at casino://app/, so saved data always belongs to the same address.
final class BundledFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "casino"
    static let start = URL(string: "casino://app/index.html")!

    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8",
                         "woff2": "font/woff2", "txt": "text/plain; charset=utf-8"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, let root = Bundle.main.resourceURL?.appending(path: "web"),
              let data = try? Data(contentsOf: root.appending(path: url.path())),
              let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
                "Content-Type": types[url.pathExtension] ?? "application/octet-stream",
                "Content-Length": String(data.count),
                "Cache-Control": "no-store", // An update to the app must never show old files
              ])
        else { return task.didFailWithError(URLError(.fileDoesNotExist)) }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
