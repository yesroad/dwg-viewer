package app.drawingviewer.twa;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

// 연결 앱 목록과 공유 목록에 나오는 액티비티. 화면 없이 받은 파일만 앱에 전달
public class OpenFileActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Intent received = getIntent();
        Uri file = Intent.ACTION_SEND.equals(received.getAction())
                ? received.getParcelableExtra(Intent.EXTRA_STREAM)
                : received.getData();
        try {
            openApp(file);
        } catch (SecurityException e) {
            // 보낸 앱이 읽기 권한을 주지 않은 파일. 파일 없이 열어 화면에서 알림
            openApp(Uri.parse(getString(R.string.launchUrl) + "?opened"));
        }
        finish();
    }

    // CLEAR_TASK는 떠 있던 화면을 지우고 새로 여는 설정. 그대로 두고 열면 크롬이 새 파일을 전달하지 않을 때가 있음
    private void openApp(Uri address) {
        startActivity(new Intent(Intent.ACTION_VIEW, address, this, LauncherActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TASK
                        | Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }
}
