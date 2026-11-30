import 'package:flutter/foundation.dart' show kDebugMode;
import 'package:webview_flutter_android/webview_flutter_android.dart';

/// 仅调试构建开启 Chrome DevTools（adb forward + CDP 排障用），正式包显式关闭。
void enableWebviewDebugging() {
  AndroidWebViewController.enableDebugging(kDebugMode);
}
