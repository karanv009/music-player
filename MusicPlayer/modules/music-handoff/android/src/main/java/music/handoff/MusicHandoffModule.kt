package music.handoff

import android.content.Intent
import android.content.ActivityNotFoundException
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.functions.Queues

class MusicHandoffModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MusicHandoff")
    AsyncFunction("send") { id: String ->
      require(Regex("[a-zA-Z0-9_-]{11}").matches(id))
      val activity = appContext.currentActivity ?: error("MusicPlayer is not active")
      val target = "com.snaptube.premium"
      try {
        activity.packageManager.getApplicationInfo(target, 0)
        val intent = Intent(Intent.ACTION_SEND).apply {
          type = "text/plain"
          setPackage(target)
          putExtra(Intent.EXTRA_TEXT, "https://www.youtube.com/watch?v=" + id)
        }
        activity.startActivity(intent)
        "opened"
      } catch (_: PackageManager.NameNotFoundException) {
        "missing"
      } catch (_: ActivityNotFoundException) {
        "unsupported"
      } catch (_: SecurityException) {
        "unsupported"
      }
    }.runOnQueue(Queues.MAIN)
  }
}
