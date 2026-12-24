import XCTest

/// Runs only in the cloud build. Launch options are read in GameView.swift.
final class CasinoTests: XCTestCase {
    @MainActor
    func testChipsSurviveClosingTheApp() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launchArguments = ["-reset", "YES", "-screen", "blackjack-play"]
        app.launch()
        // An aria-pressed button may not be listed as a button, so match any kind of element.
        tap(app.webViews.descendants(matching: .any)["$5,000"].firstMatch)
        tap(app.webViews.buttons["Yes, just deal"])
        XCTAssertTrue(app.webViews.staticTexts["$5,000"].firstMatch.waitForExistence(timeout: 10), "The table did not open with $5,000")

        app.terminate()
        app.launchArguments = ["-screen", "blackjack-play"]
        app.launch()
        XCTAssertTrue(app.webViews.staticTexts["$5,000"].firstMatch.waitForExistence(timeout: 20), "The chips were lost")
        XCTAssertFalse(app.webViews.buttons["Yes, just deal"].exists, "The app asked for a new buy-in")
    }

    @MainActor
    func testTablesOpenFromTheFloor() {
        let app = XCUIApplication()
        app.launchArguments = ["-reset", "YES"]
        app.launch()
        tap(app.webViews.buttons["Craps"])
        tap(app.webViews.buttons["How to play"])
        XCTAssertTrue(app.webViews.buttons["Strategy"].waitForExistence(timeout: 10))
    }

    @MainActor
    private func tap(_ element: XCUIElement) {
        XCTAssertTrue(element.waitForExistence(timeout: 20), "\(element) did not appear")
        element.tap()
    }
}
