package com.cdtstudios.techdynasty;

import android.content.Context;
import android.content.pm.ActivityInfo;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;

/** What the game asks of the phone it runs on. The other side of it is `src/app/native.ts`. */
@CapacitorPlugin(name = "Device")
public class DevicePlugin extends Plugin {

    private Vibrator vibrator;

    @Override
    public void load() {
        vibrator = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
        getActivity()
            .getOnBackPressedDispatcher()
            .addCallback(
                getActivity(),
                new OnBackPressedCallback(true) {
                    @Override
                    public void handleOnBackPressed() {
                        // Before the game listens there is nothing in it that could be closed.
                        if (hasListeners("back")) notifyListeners("back", new JSObject());
                        else getActivity().moveTaskToBack(true);
                    }
                }
            );
    }

    /** Which way the picture stands, whatever the phone's own setting for turning says. */
    @PluginMethod
    public void hold(PluginCall call) {
        int way = switch (call.getString("way", "")) {
            case "upright" -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT;
            case "free" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR;
            default -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE;
        };
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(way);
            call.resolve();
        });
    }

    /** Buzzes: one of the short touches that the maker of the phone has tuned, or a pattern. */
    @PluginMethod
    public void feel(PluginCall call) {
        String touch = call.getString("touch", "");
        if (!touch.isEmpty() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            vibrator.vibrate(
                VibrationEffect.createPredefined("notch".equals(touch) ? VibrationEffect.EFFECT_TICK : VibrationEffect.EFFECT_CLICK)
            );
            call.resolve();
            return;
        }
        JSArray times = call.getArray("times", new JSArray());
        JSArray strengths = call.getArray("strengths", new JSArray());
        long[] all = new long[times.length()];
        int[] strong = new int[all.length];
        try {
            for (int i = 0; i < all.length; i++) {
                all[i] = times.getLong(i);
                strong[i] = strengths.getInt(i);
            }
        } catch (JSONException wrong) {
            call.reject("Times and strengths go together, one of each");
            return;
        }
        vibrator.vibrate(VibrationEffect.createWaveform(all, strong, -1));
        call.resolve();
    }

    @PluginMethod
    public void ready(PluginCall call) {
        ((MainActivity) getActivity()).showGame();
        call.resolve();
    }

    @PluginMethod
    public void leave(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getActivity().moveTaskToBack(true);
            call.resolve();
        });
    }
}
