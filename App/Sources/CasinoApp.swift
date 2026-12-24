import SwiftUI

@main
struct CasinoApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea() // The page pads itself, using env(safe-area-inset-…)
                .background(Color("Launch").ignoresSafeArea())
        }
    }
}
