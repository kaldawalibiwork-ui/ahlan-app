# تطبيق أهلا

الصفحة من مصدر الموقع نفسه في `src/`، فلا نسختان من المحتوى. كل دفع يغيرها يبني التطبيقين ويفحصهما على هواتف محاكاة في GitHub (صفحة Actions ثم Mobile app).

```
npm ci && python3 ../build.py   # يبني www/index.html
node test.mjs                   # الحفظ والاسترجاع والمشاركة والطباعة والصوت وزر الرجوع وحواف الشاشة
node ../tools/attack-pages.mjs  # الهجوم على الموقع والتطبيق
node art.mjs screens            # الأيقونات وصور المتجر
npx cap sync                    # ينقلها إلى مشروعي android و ios (Node 24)
```

`app.js` و `app.css` إضافات التطبيق وحده. وما لا تقدر عليه الصفحة في `AhlanDevicePlugin` (أندرويد) و `CapacitorView.swift` (آيفون): الحفظ والطباعة والنطق.

الحد الأدنى: Android 8 مع WebView 111، و iOS 16.4.

## النشر

المعرف `app.ahlanhome.guide` لا يتغير بعد أول نشر.

**Google Play:** أضف في أسرار GitHub: `ANDROID_KEYSTORE_BASE64` و `ANDROID_STORE_PASSWORD` و `ANDROID_KEY_ALIAS` و `ANDROID_KEY_PASSWORD`، ثم أعد التشغيل وارفع `app-release.aab`. لا يوضع المفتاح في المستودع أبدا. وبدونه يوقع كل بناء بمفتاح تجربة مختلف، فلا يثبت الجديد فوق القديم.

**App Store:** افتح `ios/App/App.xcodeproj` في Xcode، واختر فريقك في Signing، ثم Product و Archive.

نصوص المتجرين وإجابات استبيان الخصوصية في `store/listing.md`.
