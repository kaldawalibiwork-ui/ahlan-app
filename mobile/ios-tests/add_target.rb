# يضيف هدف الاختبار إلى نسخة الفحص من مشروع Xcode، ولا يُحفظ في المستودع.
require 'xcodeproj'
root = File.expand_path('..', __dir__)
pr = Xcodeproj::Project.open("#{root}/ios/App/App.xcodeproj")
app = pr.targets.find { |t| t.name == 'App' }
t = pr.new_target(:ui_test_bundle, 'AppUITests', :ios, '16.4')
t.add_file_references([pr.new_file("#{root}/ios-tests/AppUITests.swift")])
t.add_dependency(app)
t.build_configurations.each do |c|
  c.build_settings.merge!('PRODUCT_NAME' => 'AppUITests', 'TEST_TARGET_NAME' => 'App', 'GENERATE_INFOPLIST_FILE' => 'YES', 'SWIFT_VERSION' => '5.0',
                          'PRODUCT_BUNDLE_IDENTIFIER' => 'app.ashrdaqaiq.quran.uitests', 'CODE_SIGNING_ALLOWED' => 'NO')
end
pr.save
s = Xcodeproj::XCScheme.new
s.add_build_target(app)
s.add_test_target(t)
s.set_launch_target(app)
s.save_as(pr.path, 'Check', true)
