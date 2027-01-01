package com.cdtstudios.techdynasty;

import android.os.Bundle;
import android.os.SystemClock;
import androidx.activity.EdgeToEdge;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

/** The one window of the app: the game fills all of it, and the icon hides it until there is something to see. */
public class MainActivity extends BridgeActivity {

    /** Milliseconds after which the icon goes in any case, so that nobody is left with it. */
    private static final long LONGEST = 8000;

    private volatile boolean ready = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        long since = SystemClock.uptimeMillis();
        SplashScreen.installSplashScreen(this).setKeepOnScreenCondition(() ->
            !ready && SystemClock.uptimeMillis() - since < LONGEST
        );
        registerPlugin(DevicePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Letters that grow with the settings of the phone would burst panels that are laid out to the pixel.
        if (bridge != null) bridge.getWebView().getSettings().setTextZoom(100);
    }

    /** The game has drawn its first picture. */
    void showGame() {
        ready = true;
    }

    /** The bars come back when a finger pulls them in from the edge, and after every other window. */
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus) return;
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}
