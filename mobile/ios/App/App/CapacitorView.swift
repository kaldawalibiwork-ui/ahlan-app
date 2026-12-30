import SwiftUI
import UIKit
import WebKit
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        AhlanViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

final class AhlanViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(AhlanDevicePlugin())
    }
}

/// ما لا تقدر عليه صفحة التطبيق في الآيفون: حفظ ملف في مكان يختاره المستخدم، والطباعة.
@objc(AhlanDevicePlugin)
final class AhlanDevicePlugin: CAPPlugin, CAPBridgedPlugin, UIDocumentPickerDelegate, WKNavigationDelegate {
    let identifier = "AhlanDevicePlugin"
    let jsName = "AhlanDevice"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise)
    ]
    private var saving: CAPPluginCall?
    private var printing: CAPPluginCall?
    private var paper: WKWebView?

    /// لا نقرأ إلا من مجلد out المؤقت
    @objc func save(_ call: CAPPluginCall) {
        guard let s = call.getString("uri"), let url = URL(string: s)?.standardizedFileURL.resolvingSymlinksInPath(), url.isFileURL,
              url.deletingLastPathComponent().lastPathComponent == "out", FileManager.default.isReadableFile(atPath: url.path) else {
            call.reject("bad file")
            return
        }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController, vc.presentedViewController == nil else { return call.reject("busy") }
            let picker = UIDocumentPickerViewController(forExporting: [url], asCopy: true)
            picker.delegate = self
            self.saving = call
            vc.present(picker, animated: true)
        }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        saving?.resolve(["saved": true])
        saving = nil
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        saving?.resolve(["saved": false])
        saving = nil
    }

    /// صفحة منفصلة بلا سكربت
    @objc func print(_ call: CAPPluginCall) {
        let html = call.getString("html") ?? ""
        DispatchQueue.main.async {
            let conf = WKWebViewConfiguration()
            conf.defaultWebpagePreferences.allowsContentJavaScript = false
            conf.websiteDataStore = .nonPersistent()
            let w = WKWebView(frame: CGRect(x: 0, y: 0, width: 794, height: 1123), configuration: conf)
            w.navigationDelegate = self
            self.paper = w
            self.printing = call
            w.loadHTMLString(html, baseURL: nil)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let call = printing else { return }
        printing = nil
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = call.getString("name") ?? "Ahlan"
        let c = UIPrintInteractionController.shared
        c.printInfo = info
        c.printFormatter = webView.viewPrintFormatter()
        let done: UIPrintInteractionController.CompletionHandler = { [weak self] _, _, _ in self?.paper = nil }
        if UIDevice.current.userInterfaceIdiom == .pad, let v = bridge?.viewController?.view {
            c.present(from: CGRect(x: v.bounds.midX, y: v.bounds.midY, width: 1, height: 1), in: v, animated: true, completionHandler: done)
        } else {
            c.present(animated: true, completionHandler: done)
        }
        call.resolve()
    }
}
