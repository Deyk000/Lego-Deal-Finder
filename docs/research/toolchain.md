# Local tool inventory
Observed 2026-12-07 on the Linux workspace. Git 2.56.1, Python 3.12.14 (SQLite 3.53.1), Node 24.22.3, npm 11.19.1 and OpenJDK runtime 21.0.13 respond to version checks. curl and Docker CLI resolve on PATH. Docker daemon access was not tested.
command -v found no javac, adb, sdkmanager, emulator, flutter, dart, gradle, kotlinc, swift, xcodebuild or psql. Standard Android SDK locations and /dev/kvm were absent. Android build and device checks need a provisioned SDK/toolchain. iOS build verification requires macOS and Xcode.
