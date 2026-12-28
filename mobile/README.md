# تطبيق "عشر دقائق مع القرآن"

الدروس من `quran.html` نفسها، فلا نسختان من المحتوى. كل دفع إلى المستودع يبني التطبيقين ويفحصهما في GitHub (صفحة Actions، ثم Mobile app).

```
npm ci && python3 make.py     # يبني www من quran.html
node test.mjs                 # الدروس كلها، والتذكير، والرجوع، وحواف الشاشة
node art.mjs                  # الأيقونات وصور المتجر
npx cap sync                  # ينقلها إلى مشروعي android و ios (Node 24)
```

`app.js` و `app.css` إضافات التطبيق وحده: التذكير، ونسخة ثانية من التقدم، وزر الرجوع، وحواف الشاشة.

الحد الأدنى: Android 8 مع WebView 111، و iOS 16.4.

## النشر

المعرّف `app.ashrdaqaiq.quran` لا يتغير بعد أول نشر.

**Google Play:** أضف في أسرار GitHub: `ANDROID_KEYSTORE_BASE64` و `ANDROID_STORE_PASSWORD` و `ANDROID_KEY_ALIAS` و `ANDROID_KEY_PASSWORD`، ثم أعد التشغيل، وارفع `app-release.aab`. لا يوضع المفتاح في المستودع أبدًا.

**App Store:** افتح `ios/App/App.xcodeproj` في Xcode، واختر فريقك في Signing، ثم Product و Archive.

نصوص المتجرين وإجابات استبيان الخصوصية في `store/listing.md`.
