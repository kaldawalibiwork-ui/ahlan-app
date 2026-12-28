package app.ashrdaqaiq.quran;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Older WebViews are kept inside the system bars, so the window shows behind them
        getWindow().setBackgroundDrawable(new ColorDrawable(Color.parseColor("#26362B")));
    }
}
