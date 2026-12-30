import XCTest

/// يشغل التطبيق على محاكي آيفون وآيباد ويلمس الشاشة كما يلمسها المستخدم.
final class AppUITests: XCTestCase {
    let app = XCUIApplication()
    var web: XCUIElement { app.webViews.firstMatch }

    override func setUp() { continueAfterFailure = false }

    func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name; a.lifetime = .keepAlways; add(a)
    }

    func button(_ part: String) -> XCUIElement {
        web.buttons.matching(NSPredicate(format: "label CONTAINS %@", part)).firstMatch
    }

    /// يسحب الصفحة كما يسحبها الإصبع حتى يظهر العنصر كاملا
    func reveal(_ e: XCUIElement) {
        let h = app.frame.height
        for _ in 0..<14 where !e.exists || e.frame.maxY > h * 0.85 {
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.7))
                .press(forDuration: 0.05, thenDragTo: app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.42)))
            usleep(600_000)
        }
    }

    /// الأزرار تظهر للاختبار قبل أن تنزاح شاشة البداية. وصورتها أصغر بكثير من صورة الصفحة
    func pageVisible() {
        for _ in 0..<90 where XCUIScreen.main.screenshot().pngRepresentation.count < 500_000 { sleep(1) }
        XCTAssertGreaterThan(XCUIScreen.main.screenshot().pngRepresentation.count, 500_000, "بقيت شاشة البداية")
    }

    func tap(_ part: String, _ wait: TimeInterval = 20) {
        let b = button(part)
        if !b.waitForExistence(timeout: wait) { shot("missing"); XCTFail("لا يوجد زر: \(part)\n\(app.debugDescription.prefix(3000))") }
        reveal(b); b.tap()
    }

    /// اللمسة الأولى بعد كل فتح يجب أن تستجيب. نعد اللمسات حتى الاستجابة في خمس مرات فتح
    func testFirstTap() {
        continueAfterFailure = true
        var taps: [Int] = []
        for _ in 0..<5 {
            app.launch()
            XCTAssertTrue(button("صمم ملف بيتك").waitForExistence(timeout: 60)); pageVisible()
            var n = 0
            while n < 4 && !button("أرسله").exists { n += 1; button("صمم ملف بيتك").tap(); _ = button("أرسله").waitForExistence(timeout: 8) }
            taps.append(button("أرسله").exists ? n : 99)
            app.terminate()
        }
        XCTAssertEqual(taps, [1, 1, 1, 1, 1], "عدد اللمسات حتى الاستجابة في كل فتح")
    }

    /// أول فتح بعد تثبيت جديد، والمحاكي يعمل منذ مدة: أول لمسة يجب أن تستجيب
    func testFreshTap() {
        app.launchArguments += ["-CapacitorStorage.ahlan", "none"]
        app.launch()
        XCTAssertTrue(button("صمم ملف بيتك").waitForExistence(timeout: 60)); pageVisible()
        button("صمم ملف بيتك").tap()
        let first = button("أرسله").waitForExistence(timeout: 10)
        shot("fresh-\(first ? "ok" : "lost")")
        XCTAssertTrue(first, "ضاعت أول لمسة بعد التثبيت")
    }

    /// نافذة من النظام غطت الصفحة
    func covered(_ e: XCUIElement, _ wait: TimeInterval, _ why: String) {
        /* نافذة الآيباد لا تغطي الشاشة كلها، فنبحث عن أزرارها أيضا */
        let own = NSPredicate(format: "label IN %@", ["Cancel", "إلغاء", "Save", "حفظ", "Move", "نقل", "Print", "طباعة", "Close", "إغلاق"])
        var seen = false
        for _ in 0..<Int(wait) where !seen {
            seen = !e.exists || !e.isHittable || app.navigationBars.count > 0 || app.popovers.count > 0 || app.staticTexts["ahlan-qr"].exists || app.buttons.matching(own).allElementsBoundByIndex.contains { b in !web.buttons.allElementsBoundByIndex.contains { $0.frame == b.frame } }
            if !seen { sleep(1) }
        }
        if !seen {
            shot("not-covered"); continueAfterFailure = true
            XCTFail(why + ". على الشاشة: " + app.staticTexts.allElementsBoundByIndex.suffix(8).map { $0.label }.joined(separator: " | "))
            continueAfterFailure = false
        }
        print("NOTE bars \(app.navigationBars.count) popovers \(app.popovers.count) buttons " + app.buttons.allElementsBoundByIndex.suffix(8).map { $0.label }.joined(separator: " | "))
        sleep(4)
    }

    func testJourney() {
        app.launch()
        XCTAssertTrue(button("صمم ملف بيتك").waitForExistence(timeout: 60))
        pageVisible(); shot("1-home")
        XCTAssertTrue(web.sliders["دور البيت"].waitForExistence(timeout: 30), "البيت لا يدور"); shot("1b-turn")
        /* إن ضاعت اللمسة نسجل ما على الشاشة ونكمل بقية الرحلة، فتظهر كل الأخطاء في مرة واحدة */
        for n in 1...3 where !button("أرسله").exists {
            let b = button("صمم ملف بيتك"); print("NOTE tap \(n) at \(b.exists ? b.frame : .zero) hittable \(b.exists && b.isHittable) of \(app.frame)")
            tap("صمم ملف بيتك")
            if !button("أرسله").waitForExistence(timeout: 15) {
                shot("lost-\(n)"); continueAfterFailure = true
                XCTFail("لم تفتح الصفحة باللمسة \(n). الأزرار: " + web.buttons.allElementsBoundByIndex.prefix(14).map { $0.label }.joined(separator: " | "))
                continueAfterFailure = false
            }
        }
        XCTAssertTrue(button("أرسله").exists); sleep(1); shot("2-edit")
        tap("الصالة"); sleep(1); shot("3-room")
        web.buttons["تم"].firstMatch.tap(); sleep(1)
        button("أرسله").tap()
        XCTAssertTrue(button("ورقة للطباعة").waitForExistence(timeout: 15)); shot("4-send")

        /* الباركود يحفظ في المكان الذي يختاره المستخدم */
        tap("باركود"); let save = button("احفظه صورة")
        XCTAssertTrue(save.waitForExistence(timeout: 10)); shot("5-code")
        save.tap(); covered(save, 25, "لم تفتح نافذة الحفظ"); shot("6-save")
        app.terminate(); app.launch()

        /* الملف باق بعد إغلاق التطبيق */
        let mine = web.links["ملفي"].firstMatch
        XCTAssertTrue(mine.waitForExistence(timeout: 60)); pageVisible(); mine.tap()
        XCTAssertTrue(web.staticTexts["بيتي"].firstMatch.waitForExistence(timeout: 15), "ضاع الملف بعد إعادة الفتح"); shot("7-files")
        tap("أرسله")

        /* الطباعة من نافذة الآيفون نفسها */
        tap("ورقة للطباعة"); covered(button("ورقة للطباعة"), 40, "لم تفتح نافذة الطباعة"); shot("8-print")
    }
}
