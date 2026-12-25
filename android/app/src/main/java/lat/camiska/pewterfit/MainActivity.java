package lat.camiska.pewterfit;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import androidx.activity.EdgeToEdge;
import androidx.activity.SystemBarStyle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SystemBarStyle bars = SystemBarStyle.dark(Color.TRANSPARENT);
        EdgeToEdge.enable(this, bars, bars);
        registerPlugin(CardioPlugin.class);
        registerPlugin(BackupPlugin.class);
        super.onCreate(savedInstanceState);
        if (bridge == null) return;

        // Capacitor gestiona el selector de archivos. El vídeo a pantalla completa
        // necesita que la actividad mantenga la vista que entrega el WebView.
        ViewGroup content = findViewById(android.R.id.content);
        bridge.getWebView().setWebChromeClient(new BridgeWebChromeClient(bridge) {
            private View fullscreen;
            private CustomViewCallback onExit;

            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (fullscreen != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                fullscreen = view;
                onExit = callback;
                view.setBackgroundColor(Color.BLACK);
                content.addView(view, ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
            }

            @Override
            public void onHideCustomView() {
                if (fullscreen == null) return;
                content.removeView(fullscreen);
                fullscreen = null;
                onExit.onCustomViewHidden();
                onExit = null;
            }
        });
    }
}
