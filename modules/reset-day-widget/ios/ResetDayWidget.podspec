Pod::Spec.new do |s|
  s.name           = 'ResetDayWidget'
  s.version        = '1.0.0'
  s.summary        = 'ResetDay home screen widget bridge'
  s.description    = 'App Group shared storage and WidgetKit reload bridge for ResetDay widgets'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = {
    :ios => '16.4'
  }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'WidgetKit'

  # Swift/Objective-C compatibility
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
