import SwiftUI
import WebKit

/// Shows the bundled `web` folder. Everything runs from the app itself, with no network.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }
    func makeUIView(context: Context) -> WKWebView { context.coordinator.makeWebView() }
    func updateUIView(_ view: WKWebView, context: Context) {}

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        /// Same key as in app.js.
        private let saveKey = "casino-how-to-v1"

        func makeWebView() -> WKWebView {
            let config = WKWebViewConfiguration()
            config.setURLSchemeHandler(BundledFiles(), forURLScheme: BundledFiles.scheme)
            config.userContentController.add(self, name: "save")

            let view = WKWebView(frame: .zero, configuration: config)
            view.navigationDelegate = self
            view.allowsLinkPreview = false
            view.isOpaque = false
            view.backgroundColor = UIColor(named: "Launch")
            view.scrollView.backgroundColor = UIColor(named: "Launch")
            view.scrollView.contentInsetAdjustmentBehavior = .never

            var page = BundledFiles.start
            #if DEBUG
            view.isInspectable = true
            // For screenshots and tests: -reset YES -screen blackjack-play
            if UserDefaults.standard.bool(forKey: "reset") { UserDefaults.standard.removeObject(forKey: saveKey) }
            if let screen = UserDefaults.standard.string(forKey: "screen") {
                page = URL(string: "\(page.absoluteString)#\(screen)") ?? page
            }
            #endif
            open(page, in: view)
            return view
        }

        /// Puts the app's own copy of the chips and scores back before the page starts,
        /// because iOS may clear a web view's storage or stop it before a write is finished.
        private func open(_ url: URL, in view: WKWebView) {
            let scripts = view.configuration.userContentController
            scripts.removeAllUserScripts()
            if let saved = UserDefaults.standard.string(forKey: saveKey),
               let data = try? JSONEncoder().encode(saved) {
                let source = "localStorage.setItem('\(saveKey)', \(String(decoding: data, as: UTF8.self)))"
                scripts.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
            }
            view.load(URLRequest(url: url))
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            if let saved = message.body as? String { UserDefaults.standard.set(saved, forKey: saveKey) }
        }

        /// Links such as the helpline's phone number open outside the web view.
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = action.request.url, url.scheme != BundledFiles.scheme else { return .allow }
            if action.navigationType == .linkActivated { _ = await UIApplication.shared.open(url) }
            return .cancel
        }

        /// iOS can stop the page to free memory. Without this the screen would stay blank.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            open(webView.url ?? BundledFiles.start, in: webView)
        }
    }
}
