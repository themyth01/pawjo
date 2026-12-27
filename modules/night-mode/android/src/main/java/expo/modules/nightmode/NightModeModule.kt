package expo.modules.nightmode

import android.app.UiModeManager
import android.content.Context
import android.os.Build
import com.facebook.react.modules.i18nmanager.I18nUtil
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Appearance.setColorScheme ما بيوصل لشاشة الفتح؛ هاد بينحفظ عند النظام
class NightModeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NightMode")

    // الاتجاه لازم ينضبط قبل ما تنرسم الواجهة
    OnCreate { appContext.reactContext?.let { direction(it, saved(it)) } }

    Function("getLang") { appContext.reactContext?.let { saved(it) } ?: "ar" }

    Function("setLang") { lang: String ->
      appContext.reactContext?.let {
        prefs(it).edit().putString("lang", lang).commit()
        direction(it, lang)
      }
      Unit
    }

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

  private fun prefs(context: Context) = context.getSharedPreferences("pawjo", Context.MODE_PRIVATE)
  private fun saved(context: Context) = prefs(context).getString("lang", "ar") ?: "ar"
  private fun direction(context: Context, lang: String) {
    val rtl = lang == "ar"
    I18nUtil.instance.allowRTL(context, rtl)
    I18nUtil.instance.forceRTL(context, rtl)
  }
}
