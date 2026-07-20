package app.mygrade.twa;

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Android 15+ targets launch edge-to-edge by default. Configure the cutout mode
 * before Browser Helper creates its splash/TWA window to prevent a launch crash.
 */
public class MyLauncherActivity extends LauncherActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (Build.VERSION.SDK_INT >= 35) {
            WindowManager.LayoutParams attributes = getWindow().getAttributes();
            attributes.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            getWindow().setAttributes(attributes);
        }

        super.onCreate(savedInstanceState);
    }
}
