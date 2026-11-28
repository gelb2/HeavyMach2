# HeavyMach2 앱 표시 이름

정식 iPhone·iPad, Android, 웹·PWA와 Tauri Mac에서 표시 이름을 **HeavyMach2**로 맞췄다. 치트판은 기존 이름과 분리된 저장 공간을 사용한다. [빌드와 설치](../public/build-and-install.md)

| 플랫폼 | 이름을 읽는 곳 | 정식과 치트의 신원 |
| --- | --- | --- |
| Apple | Xcode 프로젝트의 `HM2_DISPLAY_NAME`을 번들의 `CFBundleDisplayName`과 `CFBundleName`에 사용한다. | `com.gelb2.heavymach2.restored`와 `com.gelb2.heavymach2.validation` |
| Android | 제품 구성의 `app_name`을 Android 런처와 실행 오류 창에 사용한다. | `com.gelb2.heavymach2.restored`와 `com.gelb2.heavymach2.validation` |
| 웹·PWA | 설치 매니페스트 두 개, 런처 제목과 Safari 홈 화면 제안 이름에 같은 값을 쓴다. | `./normal`과 `./validation` |
| Mac | Tauri의 제품 이름을 앱 파일과 창에 사용한다. | `com.gelb2.heavymach2.desktop`과 `com.gelb2.heavymach2.desktop.validation` |

Chromium에서 정식과 치트 런처를 각각 열었다. 정식은 **HeavyMach2**, 치트는 **HeavyMach 2 QA**로 표시됐다. 가로·세로 매니페스트의 이름과 ID, Safari용 메타를 대조한 뒤 두 판 모두 게임 화면에 들어갔다.

iPad 시뮬레이터를 대상으로 만든 두 Release 번들의 Info.plist를 확인했다. 정식은 **HeavyMach2**, 치트는 **HM2 Validation**이었다. 두 번들의 앱 ID와 실행 파일 이름을 기존 값과 대조했다.

표시 이름과 설치 ID는 플랫폼에서 별도로 읽는다. [Apple 번들 표시 이름](https://developer.apple.com/documentation/bundleresources/information-property-list/cfbundledisplayname) · [Android 앱 매니페스트](https://developer.android.com/guide/topics/manifest/application-element#label) · [웹 앱 매니페스트](https://www.w3.org/TR/appmanifest/#name-member) · [Tauri 제품 이름과 ID](https://v2.tauri.app/reference/config/#productname)
