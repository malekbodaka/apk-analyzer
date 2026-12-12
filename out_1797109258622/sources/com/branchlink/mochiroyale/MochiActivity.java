package com.branchlink.mochiroyale;

import android.app.NativeActivity;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;

/* JADX INFO: loaded from: classes.dex */
public class MochiActivity extends NativeActivity {
    private WifiManager.MulticastLock lanLock;

    @Override // android.app.NativeActivity, android.app.Activity
    protected void onCreate(Bundle bundle) {
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams attributes = getWindow().getAttributes();
            attributes.layoutInDisplayCutoutMode = 1;
            getWindow().setAttributes(attributes);
        }
        getWindow().addFlags(128);
        super.onCreate(bundle);
        hideSystemUi();
        try {
            WifiManager wifiManager = (WifiManager) getApplicationContext().getSystemService("wifi");
            if (wifiManager != null) {
                WifiManager.MulticastLock multicastLockCreateMulticastLock = wifiManager.createMulticastLock("mochi-lan");
                this.lanLock = multicastLockCreateMulticastLock;
                multicastLockCreateMulticastLock.setReferenceCounted(false);
                this.lanLock.acquire();
            }
        } catch (Exception unused) {
        }
    }

    @Override // android.app.NativeActivity, android.app.Activity
    protected void onDestroy() {
        WifiManager.MulticastLock multicastLock = this.lanLock;
        if (multicastLock != null && multicastLock.isHeld()) {
            this.lanLock.release();
        }
        super.onDestroy();
    }

    @Override // android.app.NativeActivity, android.app.Activity, android.view.Window.Callback
    public void onWindowFocusChanged(boolean z) {
        super.onWindowFocusChanged(z);
        if (z) {
            hideSystemUi();
        }
    }

    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(5894);
    }
}
