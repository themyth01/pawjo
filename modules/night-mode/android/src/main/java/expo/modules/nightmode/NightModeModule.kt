package expo.modules.nightmode

import android.app.UiModeManager
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Appearance.setColorScheme ما بيوصل لشاشة الفتح؛ هاد بينحفظ عند النظام
class NightModeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NightMode")

    Function("set") { mode: String ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val night = when (mode) {
          "dark" -> UiModeManager.MODE_NIGHT_YES
          "light" -> UiModeManager.MODE_NIGHT_NO
          else -> UiModeManager.MODE_NIGHT_AUTO
        }
        appContext.reactContext?.getSystemService(UiModeManager::class.java)?.setApplicationNightMode(night)
      }
    }
  }
}
