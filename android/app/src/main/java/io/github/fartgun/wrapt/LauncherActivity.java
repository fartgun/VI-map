package io.github.fartgun.wrapt;

import android.content.Intent;
import android.net.Uri;

/**
 * Opens Wrapt full screen. When another app sends a navigation link (geo: or google.navigation:),
 * the link is passed to the web app untouched as ?nav=..., and places.js works out the destination.
 * Keeping the parsing on the web side means new link formats can be fixed without a new app release.
 */
public class LauncherActivity extends com.google.androidbrowserhelper.trusted.LauncherActivity {
    @Override
    protected Uri getLaunchingUrl() {
        Intent intent = getIntent();
        Uri data = intent == null ? null : intent.getData();
        if (data != null) {
            String scheme = data.getScheme();
            if ("geo".equalsIgnoreCase(scheme) || "google.navigation".equalsIgnoreCase(scheme)) {
                return Uri.parse(getString(R.string.launchUrl)).buildUpon()
                        .appendQueryParameter("nav", data.toString())
                        .build();
            }
        }
        return super.getLaunchingUrl();
    }
}
