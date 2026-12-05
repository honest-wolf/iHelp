/*
 * iHelp — browser-only demonstration.
 * No credentials, location, reports, or attachments are sent to a server or persisted.
 * Replace the demo services with authenticated server APIs before production use.
 * ERD alignment: currentUser represents Resident; incidents hold the shared Resident
 * links (reporterIds), while Attachment, Authority and Referral remain distinct records.
 */
(() => {
  'use strict';

  const root = document.getElementById('appRoot');
  const liveRegion = document.getElementById('liveRegion');
  if (!root) return;

  const state = {
    language: (() => { try { return localStorage.getItem('ihelp-language') === 'ar' ? 'ar' : 'en'; } catch (_) { return 'en'; } })(),
    currentUser: null,
    authMode: 'signin',
    authMethod: 'email',
    showPassword: false,
    page: 'home',
    notice: null,
    location: null,
    locationBusy: false,
    manualLocationOpen: false,
    selectedFiles: [],
    incidents: [],
    pendingReport: null,
    duplicateCandidates: [],
    selectedIncidentId: null,
    installPrompt: null,
    authContactDrafts: { email: '', phone: '' },
    authNameDraft: '',
    reportDraft: { category: '', description: '', occurredAt: '', priority: 'Medium' },
    manualDraft: { latitude: '', longitude: '', accuracy: '' },
    urgentDraft: { category: '', description: '' },
    urgentFiles: [],
    urgentLocation: null,
    urgentLocationBusy: false
  };

  // English/Arabic UI copy. Language is a presentation preference only; it is
  // persisted locally and never contains personal or incident information.
  const translations = {
    'Skip to content': 'تجاوز إلى المحتوى',
    'Choose language': 'اختر اللغة',
    'Switch language to English': 'التبديل إلى الإنجليزية',
    'Switch language to Arabic': 'التبديل إلى العربية',
    'Interactive demo': 'نسخة تجريبية تفاعلية',
    'Demo': 'تجريبي',
    'Demo receipt': 'إيصال تجريبي',
    'Install iHelp': 'تثبيت iHelp',
    'Report · Route · Follow up': 'بلّغ · وجّه · تابع',
    'Make your community ': 'اجعل مجتمعك ',
    'safer, together.': 'أكثر أمانًا، معًا.',
    'A clear way to report local incidents, share their location and follow each referral.': 'طريقة واضحة للإبلاغ عن الحوادث المحلية ومشاركة موقعها ومتابعة كل إحالة.',
    'Urgent incident? Report now': 'حالة طارئة؟ أبلغ الآن',
    'No account needed. Choose a category and attach an audio or video file.': 'لا تحتاج إلى حساب. اختر فئة وأرفق ملفًا صوتيًا أو فيديو.',
    'Start an urgent report without creating an account': 'ابدأ بلاغًا عاجلًا دون إنشاء حساب',
    'Share the right location': 'شارك الموقع الصحيح',
    'Choose GPS when you want, or enter a location manually.': 'استخدم GPS عند رغبتك أو أدخل الموقع يدويًا.',
    'Route reports more clearly': 'وجّه البلاغات بوضوح',
    'See which responsible authorities would receive a report.': 'تعرّف على الجهات المسؤولة التي قد تستلم البلاغ.',
    'Follow each referral': 'تابع كل إحالة',
    'View separate delivery states for each authority.': 'اطّلع على حالة الإرسال المستقلة لكل جهة.',
    'Create your iHelp account': 'أنشئ حساب iHelp',
    'Welcome to iHelp': 'مرحبًا بك في iHelp',
    'Set up an account to submit reports and keep track of them.': 'أنشئ حسابًا لإرسال البلاغات ومتابعتها.',
    'Sign in to report an incident and follow its progress.': 'سجّل الدخول للإبلاغ عن حادثة ومتابعة مستجداتها.',
    'Account access': 'الدخول إلى الحساب',
    'Sign in': 'تسجيل الدخول',
    'Create account': 'إنشاء حساب',
    'Choose sign-in method': 'اختر طريقة تسجيل الدخول',
    'Email': 'البريد الإلكتروني',
    'Phone': 'الهاتف',
    'Email address': 'عنوان البريد الإلكتروني',
    'Phone number': 'رقم الهاتف',
    'Full name': 'الاسم الكامل',
    'Your name': 'اسمك',
    'Include the country calling code, for example +44.': 'أدخل مفتاح الدولة، مثل ‎+44.',
    'Use an email address you can access.': 'استخدم عنوان بريد إلكتروني يمكنك الوصول إليه.',
    'Password': 'كلمة المرور',
    'At least 8 characters': '8 أحرف على الأقل',
    'Enter your password': 'أدخل كلمة المرور',
    'Hide password': 'إخفاء كلمة المرور',
    'Show password': 'إظهار كلمة المرور',
    'Hide': 'إخفاء',
    'Show': 'إظهار',
    'Use at least 8 characters. In a real deployment, authentication must be verified by a secure server.': 'استخدم 8 أحرف على الأقل. في النسخة الفعلية يجب التحقق من الهوية عبر خادم آمن.',
    'Confirm password': 'تأكيد كلمة المرور',
    'Re-enter your password': 'أعد إدخال كلمة المرور',
    'Demo mode:': 'الوضع التجريبي:',
    ' any valid email or international phone number and an 8-character password will work. No credentials are saved or sent; this prototype has no live authentication service. A production release should prefer passkeys where feasible, or use server-side password hashing with multi-factor authentication.': ' يمكن استخدام أي بريد إلكتروني صالح أو رقم هاتف دولي صالح مع كلمة مرور من 8 أحرف. لا تُحفظ بيانات الدخول ولا تُرسل؛ لا تتضمن هذه النسخة خدمة مصادقة فعلية. يُفضّل استخدام مفاتيح المرور عند الإمكان، أو تجزئة كلمات المرور على الخادم مع المصادقة متعددة العوامل.',
    'Good to see you, ': 'سعدنا بعودتك، ',
    'A better way to speak up': 'طريقة أفضل للإبلاغ',
    'Community reporting': 'الإبلاغ المجتمعي',
    'See something that needs attention?': 'هل لاحظت أمرًا يحتاج إلى اهتمام؟',
    'Report a local concern, share its location if helpful, and see which responsible authorities may receive your report.': 'أبلغ عن مشكلة محلية، وشارك موقعها إذا كان ذلك مفيدًا، وتعرّف على الجهات المسؤولة التي قد تستلم بلاغك.',
    'Report an incident': 'الإبلاغ عن حادثة',
    'Your reporting overview': 'ملخص بلاغاتك',
    'Your reports': 'بلاغاتك',
    'Active reports': 'البلاغات النشطة',
    'Authority referrals': 'الإحالات إلى الجهات',
    'Recent reports': 'أحدث البلاغات',
    'View all': 'عرض الكل',
    'Start with what you noticed': 'ابدأ بما لاحظته',
    'Your reports will appear here, along with the status of each authority referral.': 'ستظهر بلاغاتك هنا مع حالة كل إحالة إلى الجهات المختصة.',
    'Create a report': 'إنشاء بلاغ',
    'Before you report': 'قبل الإبلاغ',
    'Need emergency help?': 'هل تحتاج إلى مساعدة طارئة؟',
    'iHelp is not an emergency dispatch service. If someone is in immediate danger, or you need urgent medical help, contact your local emergency number directly.': 'iHelp ليس خدمة لإرسال فرق الطوارئ. إذا كان شخص ما في خطر فوري أو يحتاج إلى مساعدة طبية عاجلة، فاتصل مباشرة برقم الطوارئ المحلي.',
    'This demo does not contact police, ambulance, fire or municipal services.': 'هذه النسخة التجريبية لا تتصل بالشرطة أو الإسعاف أو الإطفاء أو الخدمات البلدية.',
    'iHelp interactive prototype · No real authority notifications are sent': 'نموذج iHelp تفاعلي · لا تُرسل إشعارات فعلية إلى الجهات',
    'Home': 'الرئيسية',
    'Report': 'إبلاغ',
    'My reports': 'بلاغاتي',
    'Profile': 'الملف الشخصي',
    'Main navigation': 'التنقل الرئيسي',
    'iHelp home': 'الصفحة الرئيسية لـ iHelp',
    'New report': 'بلاغ جديد',
    'Share the essentials. You can review everything before submitting.': 'شارك المعلومات الأساسية. يمكنك مراجعة كل شيء قبل الإرسال.',
    'What happened?': 'ماذا حدث؟',
    'Choose the closest category. A description is optional.': 'اختر الفئة الأقرب. الوصف اختياري.',
    'Incident category': 'فئة الحادثة',
    'Description': 'الوصف',
    '(optional)': '(اختياري)',
    'Describe what happened, what you noticed and anything responders should know — only if you can.': 'صف ما حدث وما لاحظته وأي معلومات قد تفيد فرق الاستجابة، إذا استطعت فقط.',
    'Optional · Up to 1,200 characters. Avoid including unnecessary personal details about other people.': 'اختياري · حتى 1,200 حرف. تجنب تضمين تفاصيل شخصية غير ضرورية عن الآخرين.',
    'When did it happen?': 'متى حدث ذلك؟',
    'Priority': 'الأولوية',
    'Low': 'منخفضة', 'Medium': 'متوسطة', 'High': 'مرتفعة', 'Critical': 'حرجة',
    'For immediate danger or a medical emergency, contact your local emergency number directly. Submitting here does not summon emergency services.': 'في حال وجود خطر فوري أو حالة طبية طارئة، اتصل مباشرة برقم الطوارئ المحلي. إرسال البلاغ هنا لا يستدعي فرق الطوارئ.',
    'Where did it happen?': 'أين حدث ذلك؟',
    'Use a one-time device location or enter the incident coordinates yourself.': 'استخدم موقع الجهاز مرة واحدة أو أدخل إحداثيات الحادثة يدويًا.',
    'Incident location': 'موقع الحادثة',
    'Not added. Category-based recipients can be suggested, but exact local jurisdiction may need confirmation.': 'لم تتم إضافة الموقع. يمكن اقتراح جهات حسب الفئة، لكن قد يلزم التحقق من الاختصاص الجغرافي.',
    'Device location': 'موقع الجهاز', 'Manual pin': 'تحديد يدوي',
    'Use my current location': 'استخدم موقعي الحالي',
    'Getting location…': 'جارٍ تحديد الموقع…',
    'Hide manual entry': 'إخفاء الإدخال اليدوي',
    'Enter location manually': 'أدخل الموقع يدويًا',
    'Remove location': 'إزالة الموقع',
    'Your device location is requested only after you tap the button. Use it only if the incident happened here; otherwise enter the incident coordinates manually. The app does not track you continuously.': 'لن يُطلب موقع جهازك إلا بعد الضغط على الزر. استخدمه فقط إذا وقعت الحادثة هنا؛ وإلا فأدخل إحداثيات الحادثة يدويًا. لا يتتبعك التطبيق باستمرار.',
    'Latitude': 'خط العرض', 'Longitude': 'خط الطول',
    'Estimated accuracy (metres)': 'الدقة التقديرية (متر)',
    'Optional': 'اختياري', 'Save location': 'حفظ الموقع',
    'Add evidence': 'إضافة أدلة',
    'Choose images, audio or video that help explain the incident.': 'اختر صورًا أو تسجيلات صوتية أو فيديو تساعد في توضيح الحادثة.',
    'Attachments': 'المرفقات',
    'Up to 5 files, 20 MB each. Demo only: files stay on this device and are not uploaded.': 'حتى 5 ملفات، 20 ميغابايت لكل ملف. نسخة تجريبية فقط: تبقى الملفات على هذا الجهاز ولا يتم رفعها.',
    'Remove': 'إزالة', 'Cancel': 'إلغاء',
    'Review and submit': 'مراجعة وإرسال',
    'What happens next': 'ماذا يحدث بعد ذلك؟',
    'Clear steps, one report': 'خطوات واضحة، وبلاغ واحد',
    'We check the report details.': 'نتحقق من تفاصيل البلاغ.',
    'Possible matching incidents can be linked.': 'يمكن ربط البلاغات المتشابهة بالحادثة نفسها.',
    'Eligible authorities are identified.': 'يتم تحديد الجهات المختصة.',
    'Each referral gets its own status.': 'تحصل كل إحالة على حالة مستقلة.',
    'Privacy reminder': 'تذكير بالخصوصية',
    'Share only information relevant to the incident. Add location only when it helps authorities understand where it happened.': 'شارك المعلومات المرتبطة بالحادثة فقط. أضف الموقع عندما يساعد الجهات على فهم مكان وقوعها.',
    'Demo routing checks the category against an example authority registry. It does not perform real jurisdiction-boundary checks, and no authority is contacted.': 'يفحص التوجيه التجريبي الفئة وفق سجل توضيحي للجهات. لا يجري تحققًا فعليًا من الحدود الجغرافية للاختصاص، ولا يتم الاتصال بأي جهة.',
    'Your activity': 'نشاطك',
    'Review incidents you reported and each authority referral separately.': 'راجع الحوادث التي أبلغت عنها وكل إحالة إلى جهة على حدة.',
    'No reports yet': 'لا توجد بلاغات بعد',
    'When you submit an incident, its reference and referral statuses will appear here.': 'عند إرسال بلاغ، سيظهر رقمه المرجعي وحالات الإحالة هنا.',
    'View details': 'عرض التفاصيل',
    'Report not found': 'لم يتم العثور على البلاغ',
    'This demo report may have been cleared when the page was reloaded.': 'ربما تمت إزالة هذا البلاغ التجريبي عند إعادة تحميل الصفحة.',
    'Back to reports': 'العودة إلى البلاغات',
    'Incident details': 'تفاصيل الحادثة',
    'No description provided.': 'لم يتم تقديم وصف.',
    'Reporters': 'المُبلّغون', 'Occurred': 'وقت الحدوث', 'Reported': 'وقت الإبلاغ',
    'Not provided — exact jurisdiction needs confirmation': 'لم يتم تقديمه — يلزم التحقق من الاختصاص الجغرافي',
    'Attachments (': 'المرفقات (', 'No attachments.': 'لا توجد مرفقات.',
    'Authority referrals (': 'الإحالات إلى الجهات (',
    'Each authority has an independent referral and delivery state. All delivery actions below are simulated.': 'لكل جهة إحالة وحالة تسليم مستقلة. جميع إجراءات التسليم أدناه محاكاة فقط.',
    'No automatic match was made. This incident needs manual routing in a real deployment.': 'لم يتم العثور على تطابق تلقائي. ستحتاج هذه الحادثة إلى توجيه يدوي في التطبيق الفعلي.',
    'iHelp demo: referral states and authority matching are illustrative.': 'نسخة iHelp التجريبية: حالات الإحالة ومطابقة الجهات توضيحية فقط.',
    'A real service would verify the responsible authority against official geographical boundaries.': 'ستتحقق الخدمة الفعلية من الجهة المسؤولة وفق الحدود الجغرافية الرسمية.',
    'Without a location, category-based recipients are suggested but exact local jurisdiction must be confirmed.': 'عند عدم تقديم الموقع، تُقترح الجهات حسب الفئة، لكن يجب التحقق من الاختصاص المحلي بدقة.',
    'No messages or attachments have been sent to external services.': 'لم تُرسل أي رسائل أو مرفقات إلى خدمات خارجية.',
    'Authority': 'الجهة المختصة', 'Retry (demo)': 'إعادة المحاولة (تجريبي)',
    'Simulate send': 'محاكاة الإرسال', 'Simulate delivery': 'محاكاة التسليم',
    'Simulate acknowledgement': 'محاكاة تأكيد الاستلام', 'Simulate failure': 'محاكاة الفشل',
    'Referral ': 'الإحالة ', ' · External reference ': ' · الرقم المرجعي الخارجي ',
    'Account': 'الحساب', 'Your demo session details.': 'تفاصيل جلستك التجريبية.',
    'This is a temporary demo session. Signing out lets you test another resident account in this page session; reloading or closing the page clears all demo reports and sessions.': 'هذه جلسة تجريبية مؤقتة. يتيح تسجيل الخروج اختبار حساب مُبلّغ آخر ضمن الجلسة؛ تؤدي إعادة تحميل الصفحة أو إغلاقها إلى مسح البلاغات والجلسات التجريبية.',
    'Privacy in this prototype': 'الخصوصية في هذا النموذج',
    'Your password is not stored. Reports, selected attachment metadata and location stay in this page\'s memory only. The offline service worker caches the app shell, not personal data.': 'لا تُخزّن كلمة المرور. تبقى البلاغات وبيانات المرفقات المختارة والموقع في ذاكرة الصفحة فقط. يخزّن عامل الخدمة ملفات التطبيق الأساسية دون بيانات شخصية.',
    'Sign out': 'تسجيل الخروج',
    'Fast report · No account required': 'بلاغ سريع · لا يلزم حساب',
    'Back to sign in': 'العودة إلى تسجيل الدخول',
    'Report an urgent incident': 'الإبلاغ عن حادثة طارئة',
    'Choose what is happening and attach at least one audio or video file. You do not need to write a description or create an account.': 'اختر ما يحدث وأرفق ملفًا صوتيًا أو فيديو واحدًا على الأقل. لا تحتاج إلى كتابة وصف أو إنشاء حساب.',
    'What type of emergency?': 'ما نوع الحالة الطارئة؟',
    'Common and time-critical categories appear first. Select one to continue.': 'تظهر أولًا الفئات الشائعة والحساسة للوقت. اختر فئة للمتابعة.',
    'Choose an incident category': 'اختر فئة الحادثة',
    'Add audio or video evidence': 'أضف دليلًا صوتيًا أو مرئيًا',
    'At least one audio or video file is required for an urgent anonymous report.': 'يلزم إرفاق ملف صوتي أو فيديو واحد على الأقل لإرسال بلاغ عاجل دون حساب.',
    'Choose audio or video': 'اختر ملفًا صوتيًا أو فيديو',
    'Choose an existing recording or use your device\'s media picker, where supported.': 'اختر تسجيلًا موجودًا أو استخدم أداة اختيار الوسائط في جهازك، إذا كانت مدعومة.',
    'Choose files': 'اختيار الملفات',
    'Audio or video only · Up to 3 files · 50 MB per file · Files are not uploaded in this demo.': 'صوت أو فيديو فقط · حتى 3 ملفات · 50 ميغابايت لكل ملف · لا يتم رفع الملفات في هذه النسخة التجريبية.',
    'Selected audio and video files': 'ملفات الصوت والفيديو المختارة',
    'No audio or video selected yet.': 'لم يتم اختيار ملف صوتي أو فيديو بعد.',
    'Optional details': 'تفاصيل اختيارية',
    'Skip these fields if you are short on time.': 'تجاوز هذه الحقول إذا كان وقتك ضيقًا.',
    'Add a few words only if you can. This is not required.': 'أضف بضع كلمات فقط إذا استطعت. هذا الحقل غير مطلوب.',
    'Incident location': 'موقع الحادثة',
    'Not added — optional': 'لم تتم الإضافة — اختياري',
    'Optional. Add only if it is safe and helpful. iHelp does not track continuously.': 'اختياري. أضفه فقط إذا كان ذلك آمنًا ومفيدًا. لا يتتبع iHelp موقعك باستمرار.',
    'Add current location': 'إضافة الموقع الحالي',
    'Remove': 'إزالة', 'Important:': 'مهم:',
    'iHelp is a demo and does not contact emergency services. If anyone is in immediate danger, call your local emergency number directly.': 'iHelp نسخة تجريبية ولا يتصل بخدمات الطوارئ. إذا كان أي شخص في خطر فوري، فاتصل مباشرة برقم الطوارئ المحلي.',
    'Submit urgent report': 'إرسال بلاغ عاجل',
    'Cancel and return to sign in': 'إلغاء والعودة إلى تسجيل الدخول',
    'Anonymous urgent reporting · No account or password required · Demo only': 'الإبلاغ العاجل دون اسم · لا يلزم حساب أو كلمة مرور · نسخة تجريبية فقط',
    'Urgent report created': 'تم إنشاء البلاغ العاجل',
    'Your report is recorded in this demo': 'تم تسجيل بلاغك في هذه النسخة التجريبية',
    'Urgent incident': 'حادثة طارئة', 'Critical priority': 'أولوية حرجة',
    'No account was created. Your selected media metadata and report exist only in this page session; the actual files were not uploaded.': 'لم يتم إنشاء حساب. تبقى بيانات الوسائط المختارة والبلاغ ضمن جلسة الصفحة فقط؛ ولم يتم رفع الملفات الفعلية.',
    'Suggested recipients': 'الجهات المقترحة للاستلام',
    'Manual triage required': 'يتطلب فرزًا يدويًا',
    'A location was added. Exact authority jurisdiction still requires authoritative boundary data in a production system.': 'تمت إضافة الموقع. يظل تحديد الاختصاص الدقيق للجهة بحاجة إلى بيانات حدود رسمية في النظام الفعلي.',
    'No location was provided. The category-based recipients below are illustrative; exact jurisdiction would need to be established in a real service.': 'لم يتم تقديم موقع. الجهات المقترحة أدناه توضيحية حسب الفئة؛ ويجب تحديد الاختصاص بدقة في الخدمة الفعلية.',
    'This demo did not send a notification or summon responders. For immediate danger, call your local emergency number.': 'لم ترسل هذه النسخة إشعارًا ولم تستدعِ فرق الاستجابة. في حال الخطر الفوري، اتصل برقم الطوارئ المحلي.',
    'Return to iHelp': 'العودة إلى iHelp',
    'Medical emergency': 'حالة طبية طارئة', 'Someone is seriously ill or injured': 'شخص مريض بشدة أو مصاب',
    'Fire or smoke': 'حريق أو دخان', 'Fire, smoke, explosion or immediate fire risk': 'حريق أو دخان أو انفجار أو خطر حريق وشيك',
    'Road traffic collision': 'حادث مروري', 'A crash, injured people or a dangerous obstruction': 'تصادم أو مصابون أو عائق خطير على الطريق',
    'Drowning or water emergency': 'غرق أو حالة طارئة في المياه', 'Drowning, person in water or water rescue': 'غرق أو شخص في الماء أو حاجة إلى إنقاذ مائي',
    'Violence or immediate threat': 'عنف أو تهديد فوري', 'Assault, weapon threat or immediate danger to a person': 'اعتداء أو تهديد بسلاح أو خطر فوري على شخص',
    'Building collapse': 'انهيار مبنى', 'Structural collapse, falling structure or multiple people trapped': 'انهيار هيكلي أو سقوط جزء من مبنى أو احتجاز عدة أشخاص',
    'Gas leak or chemical hazard': 'تسرب غاز أو خطر كيميائي', 'Gas smell, hazardous fumes or chemical release': 'رائحة غاز أو أبخرة خطرة أو تسرب مواد كيميائية',
    'Flooding or severe weather': 'فيضان أو طقس شديد', 'Flood water, storm damage or immediate weather danger': 'مياه فيضان أو أضرار عاصفة أو خطر جوي وشيك',
    'Electrical hazard': 'خطر كهربائي', 'Downed power lines, exposed live wires or electrical fire': 'أسلاك كهرباء ساقطة أو مكشوفة أو حريق كهربائي',
    'Person trapped or needing rescue': 'شخص عالق أو يحتاج إلى إنقاذ', 'Someone trapped, isolated or unable to get to safety': 'شخص محتجز أو معزول أو غير قادر على الوصول إلى مكان آمن',
    'Missing person / search': 'شخص مفقود / بحث', 'A missing or vulnerable person who may be at risk': 'شخص مفقود أو معرّض للخطر',
    'Environmental spill or pollution': 'تسرب أو تلوث بيئي', 'Oil, sewage, contaminated water or harmful release': 'نفط أو مياه صرف أو مياه ملوثة أو مواد ضارة متسربة',
    'Road hazard or damage': 'خطر أو تلف على الطريق', 'Blocked road, dangerous surface or damaged infrastructure': 'طريق مغلق أو سطح خطير أو بنية تحتية متضررة',
    'Hazardous waste': 'نفايات خطرة', 'Unknown chemicals, unsafe waste or dangerous dumping': 'مواد كيميائية مجهولة أو نفايات غير آمنة أو إلقاء خطير',
    'Animal in distress': 'حيوان في خطر', 'Animal rescue, injured wildlife or dangerous animal': 'إنقاذ حيوان أو حياة برية مصابة أو حيوان خطير',
    'Streetlight outage': 'تعطل إنارة الشارع', 'Failed street lighting or public electrical infrastructure': 'تعطل إنارة الشوارع أو البنية الكهربائية العامة',
    'Waste or local pollution': 'نفايات أو تلوث محلي', 'Illegal dumping, overflowing waste or local pollution': 'إلقاء غير قانوني أو حاويات ممتلئة أو تلوث محلي',
    'Other / not sure': 'أخرى / لست متأكدًا', 'Something urgent that does not fit another category': 'حالة عاجلة لا تندرج ضمن الفئات الأخرى',
    'Ambulance & emergency medical services': 'الإسعاف والخدمات الطبية الطارئة',
    'Fire & Rescue': 'الإطفاء والإنقاذ', 'Police': 'الشرطة',
    'Water Rescue & Coast Guard': 'الإنقاذ المائي وخفر السواحل',
    'Urban Search & Rescue': 'البحث والإنقاذ الحضري', 'Search & Rescue': 'البحث والإنقاذ',
    'Civil Protection': 'الحماية المدنية', 'Fire & Rescue / HazMat': 'الإطفاء والإنقاذ / المواد الخطرة',
    'Gas Emergency Operator': 'طوارئ شركة الغاز', 'Electricity Network Operator': 'مشغل شبكة الكهرباء',
    'Water Authority': 'سلطة المياه', 'Environmental Protection Agency': 'هيئة حماية البيئة',
    'Municipal Emergency Management': 'إدارة الطوارئ البلدية',
    'Municipal Public Works & Waste Services': 'الأشغال العامة وخدمات النفايات البلدية',
    'Road & Highway Authority': 'هيئة الطرق والطرق السريعة',
    'Animal Rescue & Wildlife Authority': 'خدمات إنقاذ الحيوانات وهيئة الحياة البرية',
    'Emergency Coordination / Manual Triage': 'تنسيق الطوارئ / فرز يدوي',
    'Queued': 'في قائمة الانتظار', 'Sent': 'تم الإرسال', 'Delivered': 'تم التسليم',
    'Acknowledged': 'تم تأكيد الاستلام', 'Failed': 'فشل', 'Submitted': 'مُرسل',
    'Assigned': 'تم الإسناد', 'NeedsManualRouting': 'يتطلب توجيهًا يدويًا',
    'Resolved': 'تم الحل', 'Rejected': 'مرفوض',
    'Possible match': 'تطابق محتمل',
    'Has this already been reported?': 'هل تم الإبلاغ عن هذه الحادثة من قبل؟',
    'We found an incident with a similar category, location and time. Linking to it adds you as a distinct reporter and appends your description as an additional observation. Review the match before choosing.': 'وجدنا حادثة مشابهة في الفئة والموقع والوقت. سيؤدي ربط بلاغك بها إلى إضافتك كمُبلّغ مستقل وإلحاق وصفك كملاحظة إضافية. راجع التطابق قبل الاختيار.',
    'Go back': 'رجوع', 'Create a new incident': 'إنشاء حادثة جديدة',
    'Installable web app': 'تطبيق ويب قابل للتثبيت', 'Add iHelp to your device': 'أضف iHelp إلى جهازك',
    'Share': 'مشاركة', 'Add to Home Screen': 'إضافة إلى الشاشة الرئيسية', 'Add': 'إضافة',
    'The install option is provided by Safari\'s Share menu; it may not appear in every in-app browser.': 'يوفر Safari خيار التثبيت من قائمة المشاركة؛ وقد لا يظهر في جميع المتصفحات المدمجة داخل التطبيقات.',
    'Got it': 'فهمت',
    'Start a report': 'ابدأ بلاغًا',
    'Sign in / Create account': 'تسجيل الدخول / إنشاء حساب',
    'Enter a valid international number, including its country code.': 'أدخل رقمًا دوليًا صالحًا يتضمن مفتاح الدولة.',
    'Enter a valid email address.': 'أدخل عنوان بريد إلكتروني صالحًا.',
    'Use at least 8 characters for this demo.': 'استخدم 8 أحرف على الأقل لهذه النسخة التجريبية.',
    'Enter your name.': 'أدخل اسمك.', 'The passwords do not match.': 'كلمتا المرور غير متطابقتين.',
    'Choose an incident category to continue.': 'اختر فئة الحادثة للمتابعة.',
    'Attach at least one audio or video file. A description and account are not required.': 'أرفق ملفًا صوتيًا أو فيديو واحدًا على الأقل. لا يلزم وصف أو حساب.',
    'Location is unavailable in this browser. You can still submit without it.': 'الموقع غير متاح في هذا المتصفح. لا يزال بإمكانك الإرسال دونه.',
    'One-time location added. You can remove it or submit without it.': 'تمت إضافة الموقع لمرة واحدة. يمكنك إزالته أو الإرسال دونه.',
    'Location permission was not granted.': 'لم يتم منح إذن الوصول إلى الموقع.',
    'The location request timed out.': 'انتهت مهلة طلب الموقع.',
    'The location is unavailable.': 'الموقع غير متاح.',
    'Optional location removed. You can still submit the urgent report.': 'تمت إزالة الموقع الاختياري. لا يزال بإمكانك إرسال البلاغ العاجل.',
    'The file is not uploaded in this demo.': 'لا يتم رفع الملف في هذه النسخة التجريبية.',
    'You have signed out. Shared demo incidents remain available for another test account until the page is reloaded.': 'تم تسجيل خروجك. تظل الحوادث التجريبية المشتركة متاحة لحساب اختبار آخر حتى إعادة تحميل الصفحة.',
    'iHelp was installed on this device.': 'تم تثبيت iHelp على هذا الجهاز.',
    'Report ': 'بلاغ ',
    ' saved in this demo. No external authority was contacted.': ' حُفظ في هذه النسخة التجريبية. لم يتم الاتصال بأي جهة خارجية.',
    ' moved to ': ' انتقلت حالته إلى ',
    '. This is a local simulation only.': '. هذه محاكاة محلية فقط.',
    ' marked Failed in the demo. No real delivery was attempted.': ' تم تحديدها كفاشلة في النسخة التجريبية. لم تتم محاولة تسليم فعلية.',
    ' was returned to the demo queue. A real system would apply bounded retries and backoff.': ' أُعيدت إلى قائمة الانتظار التجريبية. سيطبق النظام الفعلي عددًا محدودًا من المحاولات وفترات انتظار متزايدة.',
    'You have already been counted as a reporter for this incident.': 'تم احتسابك بالفعل كمُبلّغ عن هذه الحادثة.',
    'Review the report details before submitting.': 'راجع تفاصيل البلاغ قبل الإرسال.',
    'No report description is required.': 'لا يلزم تقديم وصف للبلاغ.',
    'Add location only when it helps authorities understand where it happened.': 'أضف الموقع فقط عندما يساعد الجهات المختصة على فهم مكان الحادثة.',
    'A description is optional.': 'الوصف اختياري.',
    'Choose a category and attach an audio or video file.': 'اختر فئة وأرفق ملفًا صوتيًا أو فيديو.',
    'Common and time-critical categories appear first. Select one to continue.': 'تظهر أولًا الفئات الشائعة والحساسة للوقت. اختر إحداها للمتابعة.',
    'Demo routing checks the category against an example authority registry.': 'يفحص التوجيه التجريبي الفئة وفق سجل توضيحي للجهات المختصة.',
    'Privacy reminder': 'تذكير بالخصوصية',
    'Share only information relevant to the incident.': 'شارك المعلومات المرتبطة بالحادثة فقط.',
    'Review incidents you reported and each authority referral separately.': 'راجع الحوادث التي أبلغت عنها وكل إحالة إلى جهة مختصة بشكل مستقل.',
    'You can review everything before submitting.': 'يمكنك مراجعة جميع التفاصيل قبل الإرسال.',
    'You can still submit without a location.': 'لا يزال بإمكانك الإرسال دون تحديد الموقع.',
    'This browser does not support device location. Enter the incident coordinates manually.': 'هذا المتصفح لا يدعم تحديد موقع الجهاز. أدخل إحداثيات الحادثة يدويًا.',
    'Requesting a one-time location fix. You can still choose manual entry.': 'جارٍ طلب تحديد الموقع لمرة واحدة. لا يزال بإمكانك اختيار الإدخال اليدوي.',
    'Location captured once. Review the coordinates and use manual entry to correct them if needed.': 'تم تحديد الموقع لمرة واحدة. راجع الإحداثيات واستخدم الإدخال اليدوي لتصحيحها عند الحاجة.',
    'The device location is unavailable.': 'موقع الجهاز غير متاح.',
    'You can enter the incident location manually.': 'يمكنك إدخال موقع الحادثة يدويًا.',
    'Enter a latitude between −90 and 90.': 'أدخل خط عرض بين ‎−90 و90.',
    'Enter a longitude between −180 and 180.': 'أدخل خط طول بين ‎−180 و180.',
    'Accuracy must be zero or a positive number.': 'يجب أن تكون قيمة الدقة صفرًا أو رقمًا موجبًا.',
    'Manual incident location saved.': 'تم حفظ موقع الحادثة يدويًا.',
    'One or more files exceeded the 20 MB demo limit and were not selected.': 'تجاوز ملف واحد أو أكثر الحد التجريبي البالغ 20 ميغابايت، لذلك لم يتم اختيارها.',
    'Only the first five supported files were selected.': 'تم اختيار أول خمسة ملفات مدعومة فقط.',
    'Only image, audio and video files are accepted.': 'تُقبل ملفات الصور والصوت والفيديو فقط.',
    'Files selected on this device. They will not be uploaded in this demo.': 'تم اختيار الملفات على هذا الجهاز. لن يتم رفعها في هذه النسخة التجريبية.',
    'Choose an incident category.': 'اختر فئة الحادثة.',
    'Keep the description under 1,200 characters.': 'اجعل الوصف أقل من 1,200 حرف.',
    'Enter when the incident happened.': 'أدخل وقت حدوث الحادثة.',
    'Files over 50 MB were not selected. Choose a smaller audio or video file.': 'لم يتم اختيار الملفات التي يتجاوز حجمها 50 ميغابايت. اختر ملفًا صوتيًا أو مرئيًا أصغر حجمًا.',
    'Only the first three audio or video files were selected.': 'تم اختيار أول ثلاثة ملفات صوتية أو مرئية فقط.',
    'Urgent reports require audio or video files. Images alone are not sufficient.': 'تتطلب البلاغات العاجلة ملفات صوتية أو مرئية. الصور وحدها لا تكفي.',
    'Audio or video selected. The file is not uploaded in this demo.': 'تم اختيار ملف صوتي أو مرئي. لا يتم رفع الملف في هذه النسخة التجريبية.',
    'Local demo': 'نسخة تجريبية محلية',
    'Unknown format': 'تنسيق غير معروف',
    'No files selected': 'لم يتم اختيار ملفات',
    'No location': 'لا يوجد موقع محدد',
    'reporter(s)': 'مُبلّغ/مُبلّغون',
    'referral(s)': 'إحالة/إحالات',
    ' m away': ' متر',
    'English': 'English', 'العربية': 'العربية'
  };
  const reverseTranslations = Object.fromEntries(Object.entries(translations).map(([en, ar]) => [ar, en]));

  function translateValue(value, targetLanguage) {
    if (!value || typeof value !== 'string') return value;
    const source = targetLanguage === 'ar' ? translations : reverseTranslations;
    const exact = value.trim();
    if (source[exact]) {
      const left = value.slice(0, value.indexOf(exact));
      const right = value.slice(value.indexOf(exact) + exact.length);
      return left + source[exact] + right;
    }
    let output = value;
    // Replace only multi-character phrases in compound/dynamic text nodes.
    const phrases = Object.entries(source).filter(([from]) => from.length >= 8 && /\s/.test(from)).sort((a, b) => b[0].length - a[0].length);
    for (const [from, to] of phrases) output = output.split(from).join(to);
    return output;
  }

  function applyLanguage(scope = root) {
    const isArabic = state.language === 'ar';
    const lang = isArabic ? 'ar' : 'en';
    document.documentElement.lang = lang;
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    document.body.lang = lang;
    document.body.dir = isArabic ? 'rtl' : 'ltr';
    if (liveRegion) { liveRegion.lang = lang; liveRegion.dir = isArabic ? 'rtl' : 'ltr'; liveRegion.textContent = translateValue(liveRegion.textContent, lang); }
    if (scope) {
      const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      textNodes.forEach((node) => {
        if (node.parentElement?.closest('script,style,[data-no-translate="true"]')) return;
        node.nodeValue = translateValue(node.nodeValue, lang);
      });
      scope.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach((element) => {
        ['placeholder', 'aria-label', 'title', 'alt'].forEach((attribute) => {
          if (element.hasAttribute(attribute)) element.setAttribute(attribute, translateValue(element.getAttribute(attribute), lang));
        });
      });
    }
    document.title = isArabic ? 'iHelp — الإبلاغ عن الطوارئ والحوادث' : 'iHelp — Emergency and incident reporting';
    document.querySelectorAll('.language-switcher [data-language]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.language === lang));
    });
    try { localStorage.setItem('ihelp-language', lang); } catch (_) { /* preference storage is optional */ }
  }

  function languageSwitcherMarkup() {
    return `<div class="language-switcher" role="group" aria-label="Choose language">
      <button type="button" class="language-option" data-action="language" data-language="en" aria-pressed="${state.language === 'en'}" aria-label="Switch language to English">
        <svg class="language-flag" viewBox="0 0 60 36" aria-hidden="true"><defs><clipPath id="ukFlagClip"><rect width="60" height="36" rx="4"/></clipPath></defs><g clip-path="url(#ukFlagClip)"><rect width="60" height="36" fill="#23406d"/><path d="M0 0 60 36M60 0 0 36" stroke="#fff" stroke-width="8"/><path d="M0 0 60 36M60 0 0 36" stroke="#c8102e" stroke-width="3.2"/><path d="M30 0v36M0 18h60" stroke="#fff" stroke-width="12"/><path d="M30 0v36M0 18h60" stroke="#c8102e" stroke-width="6.5"/></g></svg>
        <span>English</span>
      </button>
      <button type="button" class="language-option" data-action="language" data-language="ar" aria-pressed="${state.language === 'ar'}" aria-label="Switch language to Arabic">
        <img class="language-emblem" src="./icons/arab-league-emblem.svg" alt="" aria-hidden="true"><span>العربية</span>
      </button>
    </div>`;
  }

  // Editorially ordered for rapid access: the most time-critical and commonly
  // recognized emergency types appear first. Reorder using real usage data later.
  const categories = [
    { id: 'medical_emergency', label: 'Medical emergency', summary: 'Someone is seriously ill or injured', icon: 'medical', responders: ['Ambulance & emergency medical services'] },
    { id: 'fire_smoke', label: 'Fire or smoke', summary: 'Fire, smoke, explosion or immediate fire risk', icon: 'fire', responders: ['Fire & Rescue', 'Ambulance & emergency medical services', 'Police'] },
    { id: 'road_accident', label: 'Road traffic collision', summary: 'A crash, injured people or a dangerous obstruction', icon: 'collision', responders: ['Police', 'Ambulance & emergency medical services', 'Fire & Rescue', 'Road & Highway Authority'] },
    { id: 'drowning_water', label: 'Drowning or water emergency', summary: 'Drowning, person in water or water rescue', icon: 'water', responders: ['Water Rescue & Coast Guard', 'Ambulance & emergency medical services', 'Fire & Rescue', 'Police'] },
    { id: 'violence_threat', label: 'Violence or immediate threat', summary: 'Assault, weapon threat or immediate danger to a person', icon: 'shieldAlert', responders: ['Police', 'Ambulance & emergency medical services'] },
    { id: 'building_collapse', label: 'Building collapse', summary: 'Structural collapse, falling structure or multiple people trapped', icon: 'collapse', responders: ['Fire & Rescue', 'Urban Search & Rescue', 'Ambulance & emergency medical services', 'Civil Protection', 'Police'] },
    { id: 'gas_chemical', label: 'Gas leak or chemical hazard', summary: 'Gas smell, hazardous fumes or chemical release', icon: 'gas', responders: ['Fire & Rescue / HazMat', 'Gas Emergency Operator', 'Ambulance & emergency medical services', 'Police', 'Environmental Protection Agency'] },
    { id: 'flooding', label: 'Flooding or severe weather', summary: 'Flood water, storm damage or immediate weather danger', icon: 'flood', responders: ['Fire & Rescue', 'Civil Protection', 'Water Authority', 'Municipal Emergency Management'] },
    { id: 'electrical_hazard', label: 'Electrical hazard', summary: 'Downed power lines, exposed live wires or electrical fire', icon: 'electric', responders: ['Electricity Network Operator', 'Fire & Rescue', 'Police', 'Ambulance & emergency medical services'] },
    { id: 'trapped_person', label: 'Person trapped or needing rescue', summary: 'Someone trapped, isolated or unable to get to safety', icon: 'rescue', responders: ['Fire & Rescue', 'Urban Search & Rescue', 'Ambulance & emergency medical services'] },
    { id: 'missing_person', label: 'Missing person / search', summary: 'A missing or vulnerable person who may be at risk', icon: 'search', responders: ['Police', 'Search & Rescue', 'Water Rescue & Coast Guard'] },
    { id: 'environmental_spill', label: 'Environmental spill or pollution', summary: 'Oil, sewage, contaminated water or harmful release', icon: 'environment', responders: ['Environmental Protection Agency', 'Water Authority', 'Municipal Environmental Services'] },
    { id: 'road_hazard', label: 'Road hazard or damage', summary: 'Blocked road, dangerous surface or damaged infrastructure', icon: 'road', responders: ['Road & Highway Authority', 'Municipal Public Works', 'Police'] },
    { id: 'hazardous_waste', label: 'Hazardous waste', summary: 'Unknown chemicals, unsafe waste or dangerous dumping', icon: 'hazard', responders: ['Environmental Protection Agency', 'Municipal Waste Services', 'Fire & Rescue / HazMat'] },
    { id: 'animal_rescue', label: 'Animal in distress', summary: 'Animal rescue, injured wildlife or dangerous animal', icon: 'animal', responders: ['Animal Rescue Service', 'Wildlife Authority', 'Fire & Rescue'] },
    { id: 'streetlight_outage', label: 'Streetlight outage', summary: 'Failed street lighting or public electrical infrastructure', icon: 'light', responders: ['Municipal Public Works', 'Electricity Network Operator'] },
    { id: 'waste_pollution', label: 'Waste or local pollution', summary: 'Illegal dumping, overflowing waste or local pollution', icon: 'waste', responders: ['Municipal Waste Services', 'Environmental Protection Agency'] },
    { id: 'other', label: 'Other / not sure', summary: 'Something urgent that does not fit another category', icon: 'other', responders: ['Emergency Coordination / Manual Triage'] }
  ];
  const categoryLabels = Object.fromEntries(categories.map((item) => [item.id, item.label]));

  // Illustrative category-to-recipient map. A real deployment must resolve
  // jurisdiction from authoritative service-area data before dispatch.
  const authorities = [
    { id: 'AUTH-EMS', name: 'Ambulance & emergency medical services', supportedCategories: ['medical_emergency', 'fire_smoke', 'road_accident', 'drowning_water', 'violence_threat', 'building_collapse', 'gas_chemical', 'electrical_hazard', 'trapped_person'], serviceArea: 'Demo service area' },
    { id: 'AUTH-FIRE', name: 'Fire & Rescue', supportedCategories: ['fire_smoke', 'road_accident', 'drowning_water', 'building_collapse', 'flooding', 'electrical_hazard', 'trapped_person', 'animal_rescue'], serviceArea: 'Demo service area' },
    { id: 'AUTH-POLICE', name: 'Police', supportedCategories: ['fire_smoke', 'road_accident', 'drowning_water', 'violence_threat', 'building_collapse', 'gas_chemical', 'electrical_hazard', 'missing_person', 'road_hazard'], serviceArea: 'Demo service area' },
    { id: 'AUTH-WATER-RESCUE', name: 'Water Rescue & Coast Guard', supportedCategories: ['drowning_water', 'missing_person'], serviceArea: 'Demo coastal / inland water area' },
    { id: 'AUTH-URBAN-SAR', name: 'Urban Search & Rescue', supportedCategories: ['building_collapse', 'trapped_person'], serviceArea: 'Demo service area' },
    { id: 'AUTH-SEARCH-RESCUE', name: 'Search & Rescue', supportedCategories: ['missing_person'], serviceArea: 'Demo service area' },
    { id: 'AUTH-CIVIL-PROTECTION', name: 'Civil Protection', supportedCategories: ['building_collapse', 'flooding'], serviceArea: 'Demo service area' },
    { id: 'AUTH-HAZMAT', name: 'Fire & Rescue / HazMat', supportedCategories: ['gas_chemical', 'hazardous_waste'], serviceArea: 'Demo service area' },
    { id: 'AUTH-GAS', name: 'Gas Emergency Operator', supportedCategories: ['gas_chemical'], serviceArea: 'Demo service area' },
    { id: 'AUTH-ELECTRICITY', name: 'Electricity Network Operator', supportedCategories: ['electrical_hazard', 'streetlight_outage'], serviceArea: 'Demo service area' },
    { id: 'AUTH-WATER', name: 'Water Authority', supportedCategories: ['flooding', 'environmental_spill'], serviceArea: 'Demo catchment area' },
    { id: 'AUTH-ENVIRONMENT', name: 'Environmental Protection Agency', supportedCategories: ['gas_chemical', 'environmental_spill', 'hazardous_waste', 'waste_pollution'], serviceArea: 'Demo service area' },
    { id: 'AUTH-MUNICIPAL-EMERGENCY', name: 'Municipal Emergency Management', supportedCategories: ['flooding'], serviceArea: 'Demo municipality' },
    { id: 'AUTH-MUNICIPAL', name: 'Municipal Public Works & Waste Services', supportedCategories: ['road_hazard', 'streetlight_outage', 'waste_pollution', 'hazardous_waste'], serviceArea: 'Demo municipality' },
    { id: 'AUTH-ROAD', name: 'Road & Highway Authority', supportedCategories: ['road_accident', 'road_hazard'], serviceArea: 'Demo road network' },
    { id: 'AUTH-ANIMAL', name: 'Animal Rescue & Wildlife Authority', supportedCategories: ['animal_rescue'], serviceArea: 'Demo service area' },
    { id: 'AUTH-TRIAGE', name: 'Emergency Coordination / Manual Triage', supportedCategories: ['other'], serviceArea: 'Demo service area' }
  ];
  const icons = {
    plus: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    warning: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5.5 44 40H4L24 5.5Z" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round"/><path d="M24 17v11" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><circle cx="24" cy="34" r="1.9" fill="currentColor"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m3.5 10 8.5-7 8.5 7v10a1 1 0 0 1-1 1h-5.3v-6.2H9.8V21H4.5a1 1 0 0 1-1-1V10Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    report: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 3.8h7l4 4V20a1 1 0 0 1-1 1H7a2 2 0 0 1-2-2V5.8a2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.7"/><path d="M14 4v4h4M8.5 13h7M8.5 16.5h7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.5" stroke="currentColor" stroke-width="1.7"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 10.1c0 5-7 11-7 11s-7-6-7-11a7 7 0 1 1 14 0Z" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="10" r="2.2" stroke="currentColor" stroke-width="1.7"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 19 6v5.5c0 4.5-3 7.6-7 9.5-4-1.9-7-5-7-9.5V6l7-3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    medical: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="17.5" stroke="currentColor" stroke-width="2.4"/><path d="M24 14v20M14 24h20" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/><path d="M5 24h4M39 24h4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    fire: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M25 5c2 8-3 9-1 15 1 3 4 4 5 1 1-2 1-4 0-7 8 6 13 14 9 23-3 7-10 10-17 8C9 42 5 34 8 25c2-6 7-10 12-15 0 6 0 9 3 11 2-5 3-10 2-16Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 27c-4 5-5 8-2 12 2 3 7 3 9 0 3-4 0-8-4-12 0 4-2 5-3 6" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
    collision: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="m8 28 3-9c.7-2 2-3 4-3h18c2 0 3.3 1 4 3l3 9v9H8v-9Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M11 28h26M15 35h.1M33 35h.1M17 16l-2-5M31 16l2-5M5 9l5 4M43 9l-5 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19 25h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    water: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="21" r="10" stroke="currentColor" stroke-width="2.4"/><circle cx="24" cy="21" r="4" stroke="currentColor" stroke-width="2.4"/><path d="M5 34c4-3 8-3 12 0s8 3 12 0 8-3 14 0M5 41c4-3 8-3 12 0s8 3 12 0 8-3 14 0M18 13l-3-3M30 13l3-3M18 29l-3 3M30 29l3 3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    shieldAlert: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5 40 11v12c0 9-6.5 15.5-16 20-9.5-4.5-16-11-16-20V11L24 5Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 15v12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="34" r="1.8" fill="currentColor"/></svg>',
    collapse: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M8 42V8h32v34M8 17h32M8 27h32M19 8v9M30 17v10M19 27v15" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/><path d="m27 6-5 10 5 5-6 8 5 5-4 8" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 12h2M34 22h2M12 33h3" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
    gas: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M17 16V9h14v7M13 17h22v24H13V17Z" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M19 6h10M21 25c-3 4 2 6 0 10M29 24c-3 4 2 6 0 10" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="37" cy="9" r="2" stroke="currentColor" stroke-width="2"/></svg>',
    flood: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M13 25a10 10 0 0 1 19-4 8 8 0 0 1 5 14H12a7 7 0 0 1 1-10Z" stroke="currentColor" stroke-width="2.4"/><path d="m16 27-2 5M25 27l-2 5M34 27l-2 5M5 39c4-3 8-3 12 0s8 3 12 0 8-3 14 0" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    electric: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M27 5 11 26h11l-2 17 17-24H25l2-14Z" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/><path d="M6 10h7M35 8h7M5 35h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    rescue: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M8 42V7h22v35M30 14h10v28H8M17 42V28h10v14" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="22" cy="16" r="3" stroke="currentColor" stroke-width="2.2"/><path d="M16 25c1-3 3-4 6-4s5 1 6 4M36 21v9M31.5 25.5h9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    search: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="21" cy="20" r="12" stroke="currentColor" stroke-width="2.5"/><path d="m30 29 11 11M21 13v14M14 20h14" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M21 8v-3M8 20H5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
    environment: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M39 7C22 7 10 12 9 26c-.6 8 5 13 12 12C35 36 39 22 39 7Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M9 41c6-11 13-17 23-24M20 31l-1-9M27 23l8 1" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
    road: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="m16 5-7 38M32 5l7 38M24 8v7M24 21v7M24 34v7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M6 10h9l-4 9H2l4-9ZM39 10h7l-4 9h-8l5-9Z" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
    waste: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M10 14h28M17 14V9h14v5M14 18l2 24h16l2-24M20 21v16M28 21v16" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 14h34M18 7h12" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
    hazard: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5 44 41H4L24 5Z" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 16v12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="34" r="1.8" fill="currentColor"/><path d="M15 41 33 41" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg>',
    animal: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><ellipse cx="24" cy="31" rx="10" ry="8" stroke="currentColor" stroke-width="2.5"/><ellipse cx="10" cy="17" rx="4" ry="5" stroke="currentColor" stroke-width="2.3"/><ellipse cx="21" cy="11" rx="4" ry="5" stroke="currentColor" stroke-width="2.3"/><ellipse cx="32" cy="12" rx="4" ry="5" stroke="currentColor" stroke-width="2.3"/><ellipse cx="40" cy="20" rx="4" ry="5" stroke="currentColor" stroke-width="2.3"/></svg>',
    light: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5v7M8 12l5 5M40 12l-5 5M24 17a10 10 0 0 0-6 18c2 1 2 3 2 5h8c0-2 0-4 2-5a10 10 0 0 0-6-18Z" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 44h8M20 40h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    other: '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="18" stroke="currentColor" stroke-width="2.5"/><path d="M19 18a5.2 5.2 0 1 1 8.6 4c-2.3 2-3.6 2.8-3.6 6M24 35h.1" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>',
    audio: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="8" y="3" width="8" height="12" rx="4" stroke="currentColor" stroke-width="1.8"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="m16 10 5-3v10l-5-3v-4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'
  };

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return `demo-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function brandMarkup() {
    return `<a class="brand" href="#home" aria-label="iHelp home" data-action="navigate" data-page="home">
      <span class="brand-mark" aria-hidden="true">${icons.warning}</span>
      <span class="brand-name">i<span>Help</span></span>
    </a>`;
  }

  function notify(message, type = 'info') {
    state.notice = { message, type };
    if (liveRegion) liveRegion.textContent = message;
  }

  function noticeMarkup() {
    if (!state.notice) return '';
    return `<div class="notice notice-${esc(state.notice.type)}" role="status">${esc(state.notice.message)}</div>`;
  }

  function renderAuth() {
    const signup = state.authMode === 'signup';
    const phone = state.authMethod === 'phone';
    const methodLabel = phone ? 'Phone number' : 'Email address';
    const placeholder = phone ? '+44 7700 900123' : 'name@example.com';
    const passwordAutocomplete = signup ? 'new-password' : 'current-password';

    root.innerHTML = `
      <main id="main" class="auth-layout">
        <section class="auth-intro" aria-labelledby="introTitle">
          <div class="auth-brand-row">${brandMarkup()} <span class="demo-pill">Interactive demo</span><span class="auth-language-space"></span>${languageSwitcherMarkup()}</div>
          <p class="eyebrow">Report · Route · Follow up</p>
          <h1 id="introTitle">Make your community <span>safer, together.</span></h1>
          <p class="lead">A clear way to report local incidents, share their location and follow each referral.</p>
          <button type="button" class="urgent-entry-tile" data-action="start-urgent" aria-label="Start an urgent report without creating an account">
            <span class="urgent-entry-icon">${icons.warning}</span>
            <span class="urgent-entry-copy"><strong>Urgent incident? Report now</strong><small>No account needed. Choose a category and attach an audio or video file.</small></span>
            <span class="urgent-entry-arrow" aria-hidden="true">→</span>
          </button>
          <ul class="value-list">
            <li><span class="value-icon">${icons.pin}</span><span><strong>Share the right location</strong>Choose GPS when you want, or enter a location manually.</span></li>
            <li><span class="value-icon">${icons.shield}</span><span><strong>Route reports more clearly</strong>See which responsible authorities would receive a report.</span></li>
            <li><span class="value-icon">${icons.clock}</span><span><strong>Follow each referral</strong>View separate delivery states for each authority.</span></li>
          </ul>
        </section>

        <section class="auth-card" aria-labelledby="authTitle">
          <h2 id="authTitle">${signup ? 'Create your iHelp account' : 'Welcome to iHelp'}</h2>
          <p class="subheading">${signup ? 'Set up an account to submit reports and keep track of them.' : 'Sign in to report an incident and follow its progress.'}</p>
          <div class="auth-tabs" role="group" aria-label="Account access">
            <button type="button" class="auth-tab" aria-pressed="${!signup}" data-action="auth-mode" data-mode="signin">Sign in</button>
            <button type="button" class="auth-tab" aria-pressed="${signup}" data-action="auth-mode" data-mode="signup">Create account</button>
          </div>
          <div class="method-switch" role="group" aria-label="Choose sign-in method">
            <button type="button" aria-pressed="${!phone}" data-action="auth-method" data-method="email">Email</button>
            <button type="button" aria-pressed="${phone}" data-action="auth-method" data-method="phone">Phone</button>
          </div>
          ${noticeMarkup()}
          <form id="authForm" novalidate>
            ${signup ? `<div class="field"><label for="authName">Full name</label><input class="control" id="authName" name="name" type="text" autocomplete="name" maxlength="100" placeholder="Your name" value="${esc(state.authNameDraft)}" required></div>` : ''}
            <div class="field">
              <label for="authContact">${methodLabel}</label>
              <input class="control" id="authContact" name="contact" type="${phone ? 'tel' : 'email'}" inputmode="${phone ? 'tel' : 'email'}" autocomplete="${phone ? 'tel' : 'username'}" autocapitalize="off" spellcheck="false" placeholder="${esc(placeholder)}" value="${esc(state.authContactDrafts[state.authMethod])}" aria-describedby="contactHint" required>
              <small id="contactHint">${phone ? 'Include the country calling code, for example +44.' : 'Use an email address you can access.'}</small>
            </div>
            <div class="field">
              <label for="authPassword">Password</label>
              <div class="password-wrap">
                <input class="control" id="authPassword" name="password" type="${state.showPassword ? 'text' : 'password'}" autocomplete="${passwordAutocomplete}" minlength="8" maxlength="128" placeholder="${signup ? 'At least 8 characters' : 'Enter your password'}" required>
                <button type="button" class="text-button password-toggle" data-action="toggle-password" aria-label="${state.showPassword ? 'Hide password' : 'Show password'}">${state.showPassword ? 'Hide' : 'Show'}</button>
              </div>
              ${signup ? '<small>Use at least 8 characters. In a real deployment, authentication must be verified by a secure server.</small>' : ''}
            </div>
            ${signup ? `<div class="field"><label for="authConfirm">Confirm password</label><input class="control" id="authConfirm" name="confirm" type="${state.showPassword ? 'text' : 'password'}" autocomplete="new-password" minlength="8" maxlength="128" placeholder="Re-enter your password" required></div>` : ''}
            <button class="primary-button" type="submit">${signup ? 'Create account' : 'Sign in'} <span aria-hidden="true">→</span></button>
          </form>
          <p class="auth-footnote"><strong>Demo mode:</strong> any valid email or international phone number and an 8-character password will work. No credentials are saved or sent; this prototype has no live authentication service. A production release should prefer passkeys where feasible, or use server-side password hashing with multi-factor authentication.</p>
        </section>
      </main>`;
    applyLanguage();
  }

  function appHeader() {
    return `<header class="topbar">
      ${brandMarkup()}
      <div class="topbar-actions">
        ${languageSwitcherMarkup()}<span class="demo-pill">Demo</span>
        <button type="button" class="quiet-button" data-action="install"><span aria-hidden="true">＋</span><span class="install-label">Install iHelp</span></button>
      </div>
    </header>`;
  }

  function navMarkup() {
    const items = [
      ['home', 'Home', icons.home],
      ['report', 'Report', icons.report],
      ['reports', 'My reports', icons.list],
      ['profile', 'Profile', icons.user]
    ];
    return `<nav class="bottom-nav" aria-label="Main navigation">${items.map(([page, label, icon]) => `
      <button type="button" class="nav-button" data-action="navigate" data-page="${page}" ${state.page === page || (state.page === 'detail' && page === 'reports') ? 'aria-current="page"' : ''}>
        ${icon}<span>${label}</span>
      </button>`).join('')}</nav>`;
  }

  function renderApp() {
    if (!state.currentUser) {
      if (state.page === 'urgent-report') renderUrgentReport();
      else if (state.page === 'urgent-receipt') renderUrgentReceipt();
      else renderAuth();
      applyLanguage();
      return;
    }
    let content = '';
    if (state.page === 'report') content = renderReportPage();
    else if (state.page === 'reports') content = renderReportsPage();
    else if (state.page === 'detail') content = renderDetailPage();
    else if (state.page === 'profile') content = renderProfilePage();
    else content = renderHomePage();

    root.innerHTML = `<div class="app-shell">${appHeader()}<main id="main" class="content">${noticeMarkup()}${content}<div class="footer-note">iHelp interactive prototype · No real authority notifications are sent</div></main>${navMarkup()}</div>${dialogMarkup()}`;
    applyLanguage();
  }

  function renderHomePage() {
    const mine = state.incidents.filter((incident) => incident.reporterIds.includes(state.currentUser.id));
    const active = mine.filter((incident) => !['Resolved', 'Rejected'].includes(incident.status)).length;
    const referralCount = mine.reduce((sum, incident) => sum + incident.referrals.length, 0);
    const latest = mine.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
    return `<section aria-labelledby="pageTitle">
      <p class="greeting">Good to see you, ${esc(state.currentUser.name)}</p>
      <div class="hero-card">
        <div class="hero-content">
          <div class="hero-title-line"><span class="hero-symbol" aria-hidden="true">${icons.report}</span><div><p class="eyebrow">Community reporting</p><h1 id="pageTitle" tabindex="-1">See something that needs attention?</h1></div></div>
          <p>Report a local concern, share its location if helpful, and see which responsible authorities may receive your report.</p>
          <button type="button" class="primary-button" data-action="navigate" data-page="report">${icons.plus}<span>Report an incident</span></button>
        </div>
      </div>
      <div class="stat-row" aria-label="Your reporting overview">
        <div class="stat-card"><span class="stat-value">${mine.length}</span><span class="stat-label">Your reports</span></div>
        <div class="stat-card"><span class="stat-value">${active}</span><span class="stat-label">Active reports</span></div>
        <div class="stat-card"><span class="stat-value">${referralCount}</span><span class="stat-label">Authority referrals</span></div>
      </div>
      <div class="grid grid-two">
        <section>
          <div class="section-heading"><h2>Recent reports</h2><button class="text-button" type="button" data-action="navigate" data-page="reports">View all</button></div>
          ${latest.length ? `<div class="report-list">${latest.map(reportRow).join('')}</div>` : emptyReportsMarkup('Start with what you noticed', 'Your reports will appear here, along with the status of each authority referral.', true)}
        </section>
        <aside class="card">
          <p class="eyebrow">Before you report</p>
          <h2>Need emergency help?</h2>
          <p style="margin-bottom:13px;font-size:14px">iHelp is not an emergency dispatch service. If someone is in immediate danger, or you need urgent medical help, contact your local emergency number directly.</p>
          <div class="notice notice-warning" style="margin:0">This demo does not contact police, ambulance, fire or municipal services.</div>
        </aside>
      </div>
    </section>`;
  }

  function emptyReportsMarkup(title, description, withButton = false) {
    return `<div class="empty-state"><div class="empty-icon">${icons.report}</div><h3>${esc(title)}</h3><p>${esc(description)}</p>${withButton ? '<button type="button" class="secondary-button" data-action="navigate" data-page="report">Create a report</button>' : ''}</div>`;
  }

  function reportRow(incident) {
    const count = incident.reporterIds.length + (incident.anonymousReportCount || 0);
    const label = categoryLabels[incident.category] || 'Incident';
    return `<article class="report-row">
      <div class="report-row-main"><h3>${esc(label)} <span class="hint">· ${esc(incident.incidentNo)}</span></h3><p>${esc(formatDate(incident.createdAt))} · ${count} ${count === 1 ? 'reporter' : 'reporters'}${incident.anonymousReportCount ? ' (including anonymous)' : ''} · ${incident.referrals.length} ${incident.referrals.length === 1 ? 'referral' : 'referrals'}</p></div>
      <div class="report-row-actions"><span class="status-pill ${statusClass(incident.status)}">${esc(incident.status)}</span><button type="button" class="quiet-button button-small" data-action="open-incident" data-id="${esc(incident.id)}">View details</button></div>
    </article>`;
  }

  function categoryTileMarkup(category, selectedId, actionName, prefix) {
    const selected = selectedId === category.id;
    return `<button type="button" class="category-tile${selected ? ' is-selected' : ''}" data-action="${actionName}" data-category="${esc(category.id)}" aria-pressed="${selected}" aria-describedby="${prefix}-${esc(category.id)}-summary">
      <span class="category-icon" aria-hidden="true">${icons[category.icon]}</span>
      <span class="category-copy"><strong>${esc(category.label)}</strong><small id="${prefix}-${esc(category.id)}-summary">${esc(category.summary)}</small></span>
      <span class="category-check" aria-hidden="true">${selected ? '✓' : ''}</span>
    </button>`;
  }

  function renderCategoryGrid(selectedId, actionName, prefix) {
    return `<div class="category-grid" role="group" aria-label="Choose an incident category" aria-describedby="${prefix === 'urgent' ? 'urgentCategoryError' : 'incidentCategoryError'}">${categories.map((category) => categoryTileMarkup(category, selectedId, actionName, prefix)).join('')}</div>`;
  }

  function renderUrgentReport() {
    const location = state.urgentLocation;
    const locationLabel = location
      ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}${location.accuracyM != null ? ` · ±${Math.round(location.accuracyM)} m` : ''}`
      : 'Not added — optional';
    root.innerHTML = `<main id="main" class="urgent-page">
      <header class="urgent-page-header"><button type="button" class="text-button" data-action="urgent-back">← Back to sign in</button>${brandMarkup()}${languageSwitcherMarkup()}</header>
      ${noticeMarkup()}
      <section class="urgent-intro" aria-labelledby="urgentTitle">
        <span class="urgent-large-icon" aria-hidden="true">${icons.warning}</span>
        <div><p class="eyebrow">Fast report · No account required</p><h1 id="urgentTitle" tabindex="-1">Report an urgent incident</h1><p>Choose what is happening and attach at least one audio or video file. You do not need to write a description or create an account.</p></div>
      </section>
      <form id="urgentReportForm" class="urgent-form" novalidate>
        <section class="form-section" aria-labelledby="urgentCategoryHeading">
          <div class="section-title"><span class="step-number">1</span><div><h2 id="urgentCategoryHeading">What type of emergency?</h2><p>Common and time-critical categories appear first. Select one to continue.</p></div></div>
          <input type="hidden" id="urgentCategory" name="category" value="${esc(state.urgentDraft.category)}">
          ${renderCategoryGrid(state.urgentDraft.category, 'select-urgent-category', 'urgent')}
          <p id="urgentCategoryError" class="field-error" role="alert" hidden></p>
        </section>
        <section class="form-section" aria-labelledby="urgentEvidenceHeading">
          <div class="section-title"><span class="step-number">2</span><div><h2 id="urgentEvidenceHeading">Add audio or video evidence</h2><p>At least one audio or video file is required for an urgent anonymous report.</p></div></div>
          <input class="sr-only urgent-file-input" id="urgentEvidenceFiles" name="evidence" type="file" accept="audio/*,video/*" multiple aria-required="true" aria-describedby="urgentEvidenceHint">
          <label class="upload-cta" for="urgentEvidenceFiles"><span class="upload-icon">${icons.audio}${icons.video}</span><span><strong>Choose audio or video</strong><small>Choose an existing recording or use your device's media picker, where supported.</small></span><span class="upload-action">Choose files</span></label>
          <small id="urgentEvidenceHint" class="hint">Audio or video only · Up to 3 files · 50 MB per file · Files are not uploaded in this demo.</small>
          <p id="urgentFilesError" class="field-error" role="alert" hidden></p>
          ${state.urgentFiles.length ? `<ul class="selected-files" aria-label="Selected audio and video files">${state.urgentFiles.map((file, index) => `<li class="selected-file"><span class="selected-file-name"><span class="selected-file-icon" aria-hidden="true">${file.type.startsWith('audio/') ? icons.audio : icons.video}</span><span>${esc(file.name)} · ${esc(formatBytes(file.size))}</span></span><button type="button" class="text-button button-small" data-action="remove-urgent-file" data-index="${index}" aria-label="Remove ${esc(file.name)}">Remove</button></li>`).join('')}</ul>` : '<p class="empty-upload">No audio or video selected yet.</p>'}
        </section>
        <section class="form-section" aria-labelledby="urgentOptionalHeading">
          <div class="section-title"><span class="step-number">3</span><div><h2 id="urgentOptionalHeading">Optional details</h2><p>Skip these fields if you are short on time.</p></div></div>
          <div class="field"><label for="urgentDescription">Description <span class="hint">(optional)</span></label><textarea class="control" id="urgentDescription" name="description" maxlength="1200" placeholder="Add a few words only if you can. This is not required.">${esc(state.urgentDraft.description)}</textarea></div>
          <div class="urgent-location-row"><div><strong>Incident location</strong><p>${esc(locationLabel)}</p><small>Optional. Add only if it is safe and helpful. iHelp does not track continuously.</small></div><div class="urgent-location-actions"><button type="button" class="secondary-button button-small" data-action="urgent-use-location" ${state.urgentLocationBusy ? 'disabled' : ''}>${state.urgentLocationBusy ? 'Getting location…' : 'Add current location'}</button>${location ? '<button type="button" class="text-button button-small" data-action="urgent-clear-location">Remove</button>' : ''}</div></div>
        </section>
        <div class="urgent-submit-area"><div class="notice notice-warning"><strong>Important:</strong> iHelp is a demo and does not contact emergency services. If anyone is in immediate danger, call your local emergency number directly.</div><button type="submit" class="urgent-submit-button">${icons.warning}<span>Submit urgent report</span><span aria-hidden="true">→</span></button><button type="button" class="quiet-button" data-action="urgent-back">Cancel and return to sign in</button></div>
      </form>
      <p class="footer-note">Anonymous urgent reporting · No account or password required · Demo only</p>
    </main>`;
    applyLanguage();
  }

  function renderUrgentReceipt() {
    const incident = state.incidents.find((item) => item.id === state.selectedIncidentId);
    if (!incident) {
      state.page = 'home';
      renderAuth();
      return;
    }
    const refs = incident.referrals.map((referral) => {
      const authority = authorities.find((item) => item.id === referral.authorityId);
      return `<li class="urgent-recipient"><span>${esc(authority ? authority.name : 'Authority')}</span><span class="status-pill ${statusClass(referral.deliveryStatus)}">${esc(referral.deliveryStatus)}</span></li>`;
    }).join('');
    root.innerHTML = `<main id="main" class="urgent-page urgent-receipt-page">
      <header class="urgent-page-header">${brandMarkup()}<span class="demo-pill">Demo receipt</span>${languageSwitcherMarkup()}</header>
      <section class="receipt-card" aria-labelledby="receiptTitle">
        <span class="receipt-success-icon" aria-hidden="true">✓</span>
        <p class="eyebrow">Urgent report created</p><h1 id="receiptTitle" tabindex="-1">Your report is recorded in this demo</h1>
        <p class="receipt-reference">${esc(incident.incidentNo)}</p>
        <p><strong>${esc(categoryLabels[incident.category] || 'Urgent incident')}</strong> · Critical priority</p>
        <p class="hint">No account was created. Your selected media metadata and report exist only in this page session; the actual files were not uploaded.</p>
        <h2>Suggested recipients</h2><ul class="urgent-recipient-list">${refs || '<li>Manual triage required</li>'}</ul>
        ${incident.location ? '<p class="notice notice-info">A location was added. Exact authority jurisdiction still requires authoritative boundary data in a production system.</p>' : '<p class="notice notice-warning">No location was provided. The category-based recipients below are illustrative; exact jurisdiction would need to be established in a real service.</p>'}
        <p class="notice notice-warning">This demo did not send a notification or summon responders. For immediate danger, call your local emergency number.</p>
        <button type="button" class="primary-button" data-action="urgent-back-home">Return to iHelp</button>
      </section>
    </main>`;
    applyLanguage();
  }

  function renderReportPage() {
    if (!state.reportDraft.occurredAt) state.reportDraft.occurredAt = localDateTimeValue(new Date());
    const location = state.location;
    const locationSummary = location
      ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}${location.accuracyM != null ? ` · ±${Math.round(location.accuracyM)} m` : ''} · ${location.source === 'GPS' ? 'Device location' : 'Manual pin'}`
      : 'Not added. Category-based recipients can be suggested, but exact local jurisdiction may need confirmation.';
    return `<section aria-labelledby="pageTitle">
      <div class="page-heading"><div><p class="eyebrow">New report</p><h1 id="pageTitle" tabindex="-1">Report an incident</h1><p>Share the essentials. You can review everything before submitting.</p></div></div>
      <form id="reportForm" class="form-layout" novalidate>
        <div class="form-stack">
          <section class="form-section" aria-labelledby="detailsHeading">
            <div class="section-title"><span class="step-number">1</span><div><h2 id="detailsHeading">What happened?</h2><p>Choose the closest category. A description is optional.</p></div></div>
            <div class="form-grid">
              <div class="field field-full"><span class="field-label" id="incidentCategoryLabel">Incident category</span><input type="hidden" id="incidentCategory" name="category" value="${esc(state.reportDraft.category)}"><div aria-labelledby="incidentCategoryLabel">${renderCategoryGrid(state.reportDraft.category, 'select-report-category', 'standard')}</div><p id="incidentCategoryError" class="field-error" role="alert" hidden></p></div>
              <div class="field field-full"><label for="incidentDescription">Description <span class="hint">(optional)</span></label><textarea class="control" id="incidentDescription" name="description" maxlength="1200" placeholder="Describe what happened, what you noticed and anything responders should know — only if you can.">${esc(state.reportDraft.description)}</textarea><small>Optional · Up to 1,200 characters. Avoid including unnecessary personal details about other people.</small></div>
              <div class="field"><label for="occurredAt">When did it happen?</label><input class="control" id="occurredAt" name="occurredAt" type="datetime-local" required value="${esc(state.reportDraft.occurredAt || localDateTimeValue(new Date()))}"></div>
              <div class="field"><label for="incidentPriority">Priority</label><select class="control" id="incidentPriority" name="priority" required><option value="Low" ${state.reportDraft.priority === 'Low' ? 'selected' : ''}>Low</option><option value="Medium" ${state.reportDraft.priority === 'Medium' ? 'selected' : ''}>Medium</option><option value="High" ${state.reportDraft.priority === 'High' ? 'selected' : ''}>High</option><option value="Critical" ${state.reportDraft.priority === 'Critical' ? 'selected' : ''}>Critical</option></select></div>
            </div>
            <div class="notice notice-warning" style="margin:2px 0 0">For immediate danger or a medical emergency, contact your local emergency number directly. Submitting here does not summon emergency services.</div>
          </section>

          <section class="form-section" aria-labelledby="locationHeading">
            <div class="section-title"><span class="step-number">2</span><div><h2 id="locationHeading">Where did it happen?</h2><p>Use a one-time device location or enter the incident coordinates yourself.</p></div></div>
            <div class="location-box">
              <div class="location-top"><div><strong>Incident location</strong><p id="locationSummary" class="location-summary">${esc(locationSummary)}</p></div><span class="value-icon">${icons.pin}</span></div>
              <div class="location-actions">
                <button type="button" class="secondary-button button-small" data-action="use-location" ${state.locationBusy ? 'disabled' : ''}>${state.locationBusy ? 'Getting location…' : 'Use my current location'}</button>
                <button type="button" class="quiet-button button-small" data-action="toggle-manual">${state.manualLocationOpen ? 'Hide manual entry' : 'Enter location manually'}</button>
                ${location ? '<button type="button" class="text-button button-small" data-action="clear-location">Remove location</button>' : ''}
              </div>
              <p class="hint" style="margin:10px 0 0">Your device location is requested only after you tap the button. Use it only if the incident happened here; otherwise enter the incident coordinates manually. The app does not track you continuously.</p>
              ${state.manualLocationOpen ? `<div class="manual-location" id="manualLocationFields">
                <div class="field"><label for="manualLatitude">Latitude</label><input class="control" id="manualLatitude" name="manualLatitude" type="number" step="any" min="-90" max="90" placeholder="52.0907" value="${esc(state.manualDraft.latitude || (location ? location.latitude : ''))}"></div>
                <div class="field"><label for="manualLongitude">Longitude</label><input class="control" id="manualLongitude" name="manualLongitude" type="number" step="any" min="-180" max="180" placeholder="5.1214" value="${esc(state.manualDraft.longitude || (location ? location.longitude : ''))}"></div>
                <div class="field"><label for="manualAccuracy">Estimated accuracy (metres)</label><input class="control" id="manualAccuracy" name="manualAccuracy" type="number" min="0" step="1" placeholder="Optional" value="${esc(state.manualDraft.accuracy || (location && location.accuracyM != null ? location.accuracyM : ''))}"></div>
                <div class="field field-full"><button type="button" class="secondary-button" data-action="save-manual-location">Save location</button></div>
              </div>` : ''}
            </div>
          </section>

          <section class="form-section" aria-labelledby="evidenceHeading">
            <div class="section-title"><span class="step-number">3</span><div><h2 id="evidenceHeading">Add evidence <span class="hint">(optional)</span></h2><p>Choose images, audio or video that help explain the incident.</p></div></div>
            <div class="field"><label for="evidenceFiles">Attachments</label><input class="file-input" id="evidenceFiles" name="evidence" type="file" accept="image/*,audio/*,video/*" multiple><small>Up to 5 files, 20 MB each. Demo only: files stay on this device and are not uploaded.</small></div>
            ${state.selectedFiles.length ? `<ul class="selected-files" aria-label="Selected attachments">${state.selectedFiles.map((file, index) => `<li class="selected-file"><span>${esc(file.name)} · ${esc(formatBytes(file.size))}</span><button type="button" class="text-button button-small" data-action="remove-file" data-index="${index}" aria-label="Remove ${esc(file.name)}">Remove</button></li>`).join('')}</ul>` : ''}
          </section>
          <div class="form-actions"><button type="button" class="quiet-button" data-action="navigate" data-page="home">Cancel</button><button type="submit" class="primary-button">Review and submit <span aria-hidden="true">→</span></button></div>
        </div>
        <aside class="form-aside">
          <div class="card"><p class="eyebrow">What happens next</p><h2>Clear steps, one report</h2><div class="routing-list">
            <div class="routing-item"><span class="routing-icon">1</span><span>We check the report details.</span></div>
            <div class="routing-item"><span class="routing-icon">2</span><span>Possible matching incidents can be linked.</span></div>
            <div class="routing-item"><span class="routing-icon">3</span><span>Eligible authorities are identified.</span></div>
            <div class="routing-item"><span class="routing-icon">4</span><span>Each referral gets its own status.</span></div>
          </div></div>
          <div class="card"><h3>Privacy reminder</h3><p style="font-size:13px;margin:6px 0 0">Share only information relevant to the incident. Add location only when it helps authorities understand where it happened.</p></div>
          <div class="notice notice-warning">Demo routing checks the category against an example authority registry. It does not perform real jurisdiction-boundary checks, and no authority is contacted.</div>
        </aside>
      </form>
    </section>`;
  }

  function renderReportsPage() {
    const mine = state.incidents.filter((incident) => incident.reporterIds.includes(state.currentUser.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return `<section aria-labelledby="pageTitle"><div class="page-heading"><div><p class="eyebrow">Your activity</p><h1 id="pageTitle" tabindex="-1">My reports</h1><p>Review incidents you reported and each authority referral separately.</p></div><button type="button" class="primary-button" style="width:auto" data-action="navigate" data-page="report">${icons.plus} New report</button></div>
      ${mine.length ? `<div class="report-list">${mine.map(reportRow).join('')}</div>` : emptyReportsMarkup('No reports yet', 'When you submit an incident, its reference and referral statuses will appear here.', true)}
    </section>`;
  }

  function renderDetailPage() {
    const incident = state.incidents.find((item) => item.id === state.selectedIncidentId);
    if (!incident) return `<section><button class="text-button" data-action="navigate" data-page="reports">← Back to reports</button>${emptyReportsMarkup('Report not found', 'This demo report may have been cleared when the page was reloaded.')}</section>`;
    const referrals = incident.referrals.map((referral) => referralMarkup(incident, referral)).join('');
    const locationText = incident.location ? `${incident.location.latitude.toFixed(5)}, ${incident.location.longitude.toFixed(5)} · ${incident.location.source}${incident.location.accuracyM != null ? ` · ±${Math.round(incident.location.accuracyM)} m` : ''}` : 'Not provided — exact jurisdiction needs confirmation';
    return `<section aria-labelledby="pageTitle"><div class="page-heading"><div><button type="button" class="text-button" data-action="navigate" data-page="reports">← My reports</button><p class="eyebrow">${esc(incident.incidentNo)}</p><h1 id="pageTitle" tabindex="-1">${esc(categoryLabels[incident.category] || 'Incident')}</h1><p>${esc(formatDate(incident.createdAt))}</p></div><span class="status-pill ${statusClass(incident.status)}">${esc(incident.status)}</span></div>
      <div class="detail-grid">
        <div class="card"><h2>Incident details</h2><p style="white-space:pre-wrap;margin:8px 0 18px">${esc(incident.description || 'No description provided.')}</p><div class="detail-meta">
          <div class="meta-item"><small>Priority</small><strong>${esc(incident.priority)}</strong></div>
          <div class="meta-item"><small>Reporters</small><strong>${incident.reporterIds.length + (incident.anonymousReportCount || 0)}</strong></div>
          <div class="meta-item"><small>Occurred</small><strong>${esc(formatDate(incident.occurredAt))}</strong></div>
          <div class="meta-item"><small>Reported</small><strong>${esc(formatDate(incident.createdAt))}</strong></div>
          <div class="meta-item" style="grid-column:1/-1"><small>Location</small><strong>${esc(locationText)}</strong></div>
        </div>
        ${incident.location && incident.location.address ? `<p class="hint" style="margin:12px 0 0">${esc(incident.location.address)}</p>` : ''}
        <div class="section-heading"><h2>Attachments (${incident.attachments.length})</h2></div>
        ${incident.attachments.length ? `<ul class="selected-files">${incident.attachments.map(file => `<li class="selected-file"><span>${esc(file.fileName)} · ${esc(file.mimeType || 'Unknown format')}</span><span class="hint">Local demo</span></li>`).join('')}</ul>` : '<p class="hint">No attachments.</p>'}
      </div>
      <div class="card"><h2>Authority referrals (${incident.referrals.length})</h2><p style="font-size:13px;margin:5px 0 14px">Each authority has an independent referral and delivery state. All delivery actions below are simulated.</p>
        ${incident.referrals.length ? `<div class="referral-list">${referrals}</div>` : '<div class="notice notice-warning" style="margin:0">No automatic match was made. This incident needs manual routing in a real deployment.</div>'}
      </div></div>
      <div class="notice notice-info" style="margin-top:16px">iHelp demo: referral states and authority matching are illustrative. ${incident.location ? 'A real service would verify the responsible authority against official geographical boundaries.' : 'Without a location, category-based recipients are suggested but exact local jurisdiction must be confirmed.'} No messages or attachments have been sent to external services.</div>
    </section>`;
  }

  function referralMarkup(incident, referral) {
    const authority = authorities.find((item) => item.id === referral.authorityId);
    const authorityName = authority ? authority.name : 'Authority';
    const nextLabel = referral.status === 'Queued' ? 'Simulate send' : referral.status === 'Sent' ? 'Simulate delivery' : referral.status === 'Delivered' ? 'Simulate acknowledgement' : null;
    const buttons = referral.status === 'Acknowledged'
      ? ''
      : `<div class="referral-actions">${referral.status === 'Failed' ? `<button type="button" class="secondary-button button-small" data-action="retry-referral" data-id="${esc(referral.id)}">Retry (demo)</button>` : `${nextLabel ? `<button type="button" class="secondary-button button-small" data-action="advance-referral" data-id="${esc(referral.id)}">${nextLabel}</button>` : ''}${['Queued', 'Sent'].includes(referral.status) ? `<button type="button" class="quiet-button button-small" data-action="fail-referral" data-id="${esc(referral.id)}">Simulate failure</button>` : ''}`}</div>`;
    return `<article class="referral-card"><div class="referral-head"><strong>${esc(authorityName)}</strong><span class="status-pill ${statusClass(referral.status)}">${esc(referral.status)}</span></div><p>Referral ${esc(referral.id)}${referral.externalReference ? ` · External reference ${esc(referral.externalReference)}` : ''}</p>${buttons}</article>`;
  }

  function renderProfilePage() {
    const user = state.currentUser;
    return `<section aria-labelledby="pageTitle"><div class="page-heading"><div><p class="eyebrow">Account</p><h1 id="pageTitle" tabindex="-1">Profile</h1><p>Your demo session details.</p></div></div>
      <div class="card" style="max-width:640px"><div class="profile-head"><div class="profile-avatar" aria-hidden="true">${esc((user.name || 'i').trim().charAt(0).toUpperCase())}</div><div><h2>${esc(user.name)}</h2><p>${esc(user.contact)}</p></div></div>
        <div class="notice notice-info">This is a temporary demo session. Signing out lets you test another resident account in this page session; reloading or closing the page clears all demo reports and sessions.</div>
        <h3>Privacy in this prototype</h3><p style="font-size:14px">Your password is not stored. Reports, selected attachment metadata and location stay in this page's memory only. The offline service worker caches the app shell, not personal data.</p>
        <button type="button" class="danger-button" data-action="signout">Sign out</button>
      </div>
    </section>`;
  }

  function dialogMarkup() {
    return `<dialog class="dialog" id="duplicateDialog" aria-labelledby="duplicateTitle"><div class="dialog-inner" id="duplicateDialogContent"></div></dialog>
      <dialog class="dialog" id="installDialog" aria-labelledby="installTitle"><div class="dialog-inner" id="installDialogContent"></div></dialog>`;
  }

  function statusClass(status) {
    return `status-${String(status || '').toLowerCase().replace(/[^a-z]/g, '')}`;
  }

  function localDateTimeValue(date) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(state.language === 'ar' ? 'ar' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
  }

  function formatBytes(bytes) {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function setPage(page) {
    state.page = page;
    state.notice = null;
    renderApp();
    const heading = root.querySelector('#pageTitle');
    if (heading) heading.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function validContact(value, method) {
    const clean = value.trim();
    if (method === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
    return /^\+?[1-9]\d{7,14}$/.test(clean.replace(/[\s().-]/g, ''));
  }

  function handleAuthSubmit(form) {
    const data = new FormData(form);
    const contact = String(data.get('contact') || '').trim();
    const password = String(data.get('password') || '');
    const signup = state.authMode === 'signup';
    const name = String(data.get('name') || '').trim();
    const confirm = String(data.get('confirm') || '');

    if (!validContact(contact, state.authMethod)) {
      showFieldError('authContact', state.authMethod === 'phone' ? 'Enter a valid international number, including its country code.' : 'Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      showFieldError('authPassword', 'Use at least 8 characters for this demo.');
      return;
    }
    if (signup && !name) {
      showFieldError('authName', 'Enter your name.');
      return;
    }
    if (signup && password !== confirm) {
      showFieldError('authConfirm', 'The passwords do not match.');
      return;
    }

    state.currentUser = {
      id: uuid(),
      name: signup ? name : (state.authMethod === 'email' ? contact.split('@')[0] : 'iHelp user'),
      contact,
      contactMethod: state.authMethod
    };
    state.page = 'home';
    state.notice = { message: signup ? 'Demo account created. You are signed in.' : 'You are signed in to the iHelp demo.', type: 'success' };
    state.location = null;
    state.selectedFiles = [];
    renderApp();
    focusMainHeading();
  }

  function showFieldError(id, message) {
    const field = document.getElementById(id);
    if (!field) return;
    field.setCustomValidity(message);
    field.reportValidity();
    field.addEventListener('input', () => field.setCustomValidity(''), { once: true });
  }

  function focusMainHeading() {
    const heading = root.querySelector('#pageTitle');
    if (heading) heading.focus({ preventScroll: true });
  }

  function startLocationRequest() {
    if (!navigator.geolocation) {
      notify('This browser does not support device location. Enter the incident coordinates manually.', 'warning');
      renderApp();
      return;
    }
    state.locationBusy = true;
    notify('Requesting a one-time location fix. You can still choose manual entry.', 'info');
    renderApp();
    navigator.geolocation.getCurrentPosition((position) => {
      const coords = position.coords;
      state.location = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyM: Number.isFinite(coords.accuracy) ? coords.accuracy : null,
        capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
        source: 'GPS',
        address: ''
      };
      state.locationBusy = false;
      state.manualLocationOpen = false;
      state.manualDraft = { latitude: String(coords.latitude), longitude: String(coords.longitude), accuracy: Number.isFinite(coords.accuracy) ? String(coords.accuracy) : '' };
      notify('Location captured once. Review the coordinates and use manual entry to correct them if needed.', 'success');
      renderApp();
    }, (error) => {
      state.locationBusy = false;
      const reason = error && error.code === 1 ? 'Location permission was not granted.' : error && error.code === 3 ? 'The location request timed out.' : 'The device location is unavailable.';
      notify(`${reason} You can enter the incident location manually.`, 'warning');
      state.manualLocationOpen = true;
      renderApp();
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  }

  function saveManualLocation() {
    const latField = document.getElementById('manualLatitude');
    const lonField = document.getElementById('manualLongitude');
    if (!latField || !lonField) return;
    const latitude = Number(latField.value);
    const longitude = Number(lonField.value);
    if (latField.value.trim() === '' || !Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
      showFieldError('manualLatitude', 'Enter a latitude between −90 and 90.');
      return;
    }
    if (lonField.value.trim() === '' || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
      showFieldError('manualLongitude', 'Enter a longitude between −180 and 180.');
      return;
    }
    const accuracyRaw = document.getElementById('manualAccuracy')?.value.trim() || '';
    const accuracy = accuracyRaw === '' ? null : Number(accuracyRaw);
    if (accuracy !== null && (!Number.isFinite(accuracy) || accuracy < 0)) {
      showFieldError('manualAccuracy', 'Accuracy must be zero or a positive number.');
      return;
    }
    state.location = { latitude, longitude, accuracyM: accuracy, capturedAt: new Date().toISOString(), source: 'Manual', address: '' };
    state.manualDraft = { latitude: String(latitude), longitude: String(longitude), accuracy: accuracy === null ? '' : String(accuracy) };
    state.manualLocationOpen = false;
    notify('Manual incident location saved.', 'success');
    renderApp();
  }

  function handleFileSelection(input) {
    const files = Array.from(input.files || []);
    const allowed = files.filter((file) => /^(image|audio|video)\//i.test(file.type));
    const tooLarge = allowed.filter((file) => file.size > 20 * 1024 * 1024);
    const valid = allowed.filter((file) => file.size <= 20 * 1024 * 1024);
    state.selectedFiles = valid.slice(0, 5).map((file) => ({ name: file.name, size: file.size, type: file.type || 'application/octet-stream' }));
    if (tooLarge.length) notify('One or more files exceeded the 20 MB demo limit and were not selected.', 'warning');
    else if (allowed.length > 5) notify('Only the first five supported files were selected.', 'warning');
    else if (files.length !== allowed.length) notify('Only image, audio and video files are accepted.', 'warning');
    else if (valid.length) notify('Files selected on this device. They will not be uploaded in this demo.', 'info');
    renderApp();
  }

  function handleReportSubmit(form) {
    const data = new FormData(form);
    const category = String(data.get('category') || '');
    const description = String(data.get('description') || '').trim();
    const occurredDate = new Date(String(data.get('occurredAt') || ''));
    const occurredAt = Number.isNaN(occurredDate.getTime()) ? '' : occurredDate.toISOString();
    const priority = String(data.get('priority') || 'Medium');

    if (!Object.hasOwn(categoryLabels, category)) {
      const error = document.getElementById('incidentCategoryError');
      if (error) { error.textContent = 'Choose an incident category.'; error.hidden = false; }
      root.querySelector('[data-action="select-report-category"]')?.focus();
      return;
    }
    if (description.length > 1200) {
      showFieldError('incidentDescription', 'Keep the description under 1,200 characters.');
      return;
    }
    if (!occurredAt) {
      showFieldError('occurredAt', 'Enter when the incident happened.');
      return;
    }
    const report = {
      category,
      description,
      occurredAt,
      priority: ['Low', 'Medium', 'High', 'Critical'].includes(priority) ? priority : 'Medium',
      location: state.location ? { ...state.location } : null,
      attachments: state.selectedFiles.map((file) => ({
        id: uuid(), fileName: file.name, mimeType: file.type, size: file.size,
        storageKey: `demo-local-${uuid()}`, uploadDate: new Date().toISOString(), descriptionText: ''
      }))
    };
    state.pendingReport = report;
    const candidates = findDuplicateCandidates(report);
    if (candidates.length) {
      state.duplicateCandidates = candidates;
      renderApp();
      openDuplicateDialog();
    } else {
      finalizeReport(null);
    }
  }

  function detectAudioVideoType(file) {
    const declared = String(file.type || '').toLowerCase();
    if (/^(audio|video)\//.test(declared)) return declared;
    const extension = String(file.name || '').split('.').pop().toLowerCase();
    const audioExtensions = new Set(['aac', 'aif', 'aiff', 'alac', 'flac', 'm4a', 'm4b', 'mp3', 'oga', 'ogg', 'opus', 'wav', 'weba']);
    const videoExtensions = new Set(['3gp', 'avi', 'm4v', 'mkv', 'mov', 'mp4', 'mpeg', 'mpg', 'ogv', 'webm']);
    if (audioExtensions.has(extension)) return 'audio/unknown';
    if (videoExtensions.has(extension)) return 'video/unknown';
    return '';
  }

  function handleUrgentFileSelection(input) {
    const files = Array.from(input.files || []);
    const classified = files.map((file) => ({ file, mediaType: detectAudioVideoType(file) }));
    const supported = classified.filter((item) => item.mediaType);
    const valid = supported.filter((item) => item.file.size <= 50 * 1024 * 1024);
    state.urgentFiles = valid.slice(0, 3).map(({ file, mediaType }) => ({ name: file.name, size: file.size, type: mediaType }));
    const tooLarge = supported.some((item) => item.file.size > 50 * 1024 * 1024);
    const unsupported = files.length !== supported.length;
    const tooMany = valid.length > 3;
    if (tooLarge) notify('Files over 50 MB were not selected. Choose a smaller audio or video file.', 'warning');
    else if (tooMany) notify('Only the first three audio or video files were selected.', 'warning');
    else if (unsupported) notify('Urgent reports require audio or video files. Images alone are not sufficient.', 'warning');
    else if (valid.length) notify('Audio or video selected. The file is not uploaded in this demo.', 'info');
    renderApp();
  }

  function startUrgentLocationRequest() {
    if (!navigator.geolocation) {
      notify('Location is unavailable in this browser. You can still submit without it.', 'warning');
      renderApp();
      return;
    }
    state.urgentLocationBusy = true;
    renderApp();
    navigator.geolocation.getCurrentPosition((position) => {
      const coords = position.coords;
      state.urgentLocation = {
        latitude: coords.latitude, longitude: coords.longitude,
        accuracyM: Number.isFinite(coords.accuracy) ? coords.accuracy : null,
        capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
        source: 'GPS', address: ''
      };
      state.urgentLocationBusy = false;
      notify('One-time location added. You can remove it or submit without it.', 'success');
      renderApp();
    }, (error) => {
      state.urgentLocationBusy = false;
      const reason = error && error.code === 1 ? 'Location permission was not granted.' : error && error.code === 3 ? 'The location request timed out.' : 'The location is unavailable.';
      notify(`${reason} You can still submit without a location.`, 'warning');
      renderApp();
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  }

  function handleUrgentReportSubmit(form) {
    const data = new FormData(form);
    const category = String(data.get('category') || state.urgentDraft.category || '');
    const description = String(data.get('description') || '').trim();
    if (!Object.hasOwn(categoryLabels, category)) {
      const error = document.getElementById('urgentCategoryError');
      if (error) { error.textContent = 'Choose an incident category to continue.'; error.hidden = false; }
      const firstCategory = root.querySelector('[data-action="select-urgent-category"]');
      firstCategory?.focus();
      firstCategory?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    if (!state.urgentFiles.some((file) => /^(audio|video)\//i.test(file.type))) {
      const error = document.getElementById('urgentFilesError');
      if (error) { error.textContent = 'Attach at least one audio or video file. A description and account are not required.'; error.hidden = false; }
      document.getElementById('urgentEvidenceFiles')?.focus();
      return;
    }
    if (description.length > 1200) {
      showFieldError('urgentDescription', 'Keep the optional description under 1,200 characters.');
      return;
    }
    const attachments = state.urgentFiles.map((file) => ({
      id: uuid(), fileName: file.name, mimeType: file.type, size: file.size,
      storageKey: `demo-local-${uuid()}`, uploadDate: new Date().toISOString(), descriptionText: ''
    }));
    const next = state.incidents.length + 1;
    const now = new Date().toISOString();
    const incident = {
      id: uuid(), incidentNo: `INC-DEMO-${String(next).padStart(4, '0')}`,
      category, description, occurredAt: now, createdAt: now, priority: 'Critical',
      status: 'Submitted', location: state.urgentLocation ? { ...state.urgentLocation } : null,
      attachments, reporterIds: [], anonymousReportCount: 1, isUrgent: true, referrals: []
    };
    const matchedAuthorities = authorities.filter((authority) => authority.supportedCategories.includes(category));
    for (const authority of matchedAuthorities) {
      incident.referrals.push({
        id: `REF-DEMO-${String(state.incidents.reduce((sum, item) => sum + item.referrals.length, 0) + incident.referrals.length + 1).padStart(4, '0')}`,
        incidentId: incident.id, authorityId: authority.id,
        createdAt: now, sentAt: null, deliveryStatus: 'Queued',
        externalReference: null, attemptCount: 0
      });
    }
    incident.status = incident.referrals.length ? 'Assigned' : 'NeedsManualRouting';
    state.incidents.push(incident);
    state.selectedIncidentId = incident.id;
    state.urgentDraft = { category: '', description: '' };
    state.urgentFiles = [];
    state.urgentLocation = null;
    state.page = 'urgent-receipt';
    state.notice = null;
    renderApp();
    focusMainHeading();
  }

  function findDuplicateCandidates(report) {
    if (!report.location) return [];
    return state.incidents.filter((incident) => {
      if (incident.category !== report.category || !incident.location) return false;
      const timeDifference = Math.abs(new Date(incident.occurredAt).getTime() - new Date(report.occurredAt).getTime());
      const distance = haversineMeters(report.location.latitude, report.location.longitude, incident.location.latitude, incident.location.longitude);
      return distance <= 400 && timeDifference <= 24 * 60 * 60 * 1000;
    }).slice(0, 5);
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const toRad = (degrees) => degrees * Math.PI / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function openDuplicateDialog() {
    const dialog = document.getElementById('duplicateDialog');
    const content = document.getElementById('duplicateDialogContent');
    if (!dialog || !content) return;
    content.innerHTML = `<p class="eyebrow">Possible match</p><h2 id="duplicateTitle">Has this already been reported?</h2><p>We found an incident with a similar category, location and time. Linking to it adds you as a distinct reporter and appends your description as an additional observation. Review the match before choosing.</p>
      <div class="candidate-list">${state.duplicateCandidates.map((candidate) => `<button type="button" class="candidate-button" data-action="link-existing" data-id="${esc(candidate.id)}"><strong>${esc(candidate.incidentNo)} · ${esc(categoryLabels[candidate.category])}</strong><small>${esc(formatDate(candidate.occurredAt))} · ${Math.round(haversineMeters(state.pendingReport.location.latitude, state.pendingReport.location.longitude, candidate.location.latitude, candidate.location.longitude))} m away · ${candidate.reporterIds.length + (candidate.anonymousReportCount || 0)} reporter(s)</small></button>`).join('')}</div>
      <div class="dialog-actions"><button type="button" class="quiet-button" data-action="cancel-duplicate">Go back</button><button type="button" class="primary-button" data-action="create-new-anyway">Create a new incident</button></div>`;
    applyLanguage(content);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function finalizeReport(existingIncidentId) {
    const report = state.pendingReport;
    if (!report || !state.currentUser) return;
    let incident = existingIncidentId ? state.incidents.find((item) => item.id === existingIncidentId) : null;
    if (incident) {
      if (!incident.reporterIds.includes(state.currentUser.id)) incident.reporterIds.push(state.currentUser.id);
      else notify('You have already been counted as a reporter for this incident.', 'info');
      if (report.description && !incident.description.includes(report.description)) {
        incident.description = `${incident.description}\n\nAdditional observation:\n${report.description}`;
      }
      incident.attachments.push(...report.attachments);
      if (report.priority === 'Critical' || priorityRank(report.priority) > priorityRank(incident.priority)) incident.priority = report.priority;
    } else {
      const next = state.incidents.length + 1;
      const now = new Date().toISOString();
      incident = {
        id: uuid(), incidentNo: `INC-DEMO-${String(next).padStart(4, '0')}`,
        category: report.category, description: report.description,
        occurredAt: report.occurredAt, createdAt: now, priority: report.priority,
        status: 'Submitted', location: report.location, attachments: report.attachments,
        reporterIds: [state.currentUser.id], referrals: []
      };
      state.incidents.push(incident);
    }

    const matchedAuthorities = authorities.filter((authority) => authority.supportedCategories.includes(incident.category));
    if (!matchedAuthorities.length) {
      incident.status = 'NeedsManualRouting';
    } else {
      for (const authority of matchedAuthorities) {
        const existing = incident.referrals.find((referral) => referral.authorityId === authority.id);
        if (!existing) {
          incident.referrals.push({
            id: `REF-DEMO-${String(state.incidents.reduce((sum, item) => sum + item.referrals.length, 0) + 1).padStart(4, '0')}`,
            incidentId: incident.id, authorityId: authority.id,
            createdAt: new Date().toISOString(), sentAt: null,
            deliveryStatus: 'Queued', externalReference: null, attemptCount: 0
          });
        }
      }
      incident.status = incident.referrals.length ? 'Assigned' : 'NeedsManualRouting';
    }

    state.selectedIncidentId = incident.id;
    state.pendingReport = null;
    state.duplicateCandidates = [];
    state.selectedFiles = [];
    state.location = null;
    state.manualLocationOpen = false;
    state.reportDraft = { category: '', description: '', occurredAt: '', priority: 'Medium' };
    state.manualDraft = { latitude: '', longitude: '', accuracy: '' };
    state.page = 'detail';
    state.notice = { message: `Report ${incident.incidentNo} saved in this demo. No external authority was contacted.`, type: 'success' };
    renderApp();
    focusMainHeading();
  }

  function priorityRank(priority) {
    return ({ Low: 1, Medium: 2, High: 3, Critical: 4 })[priority] || 0;
  }

  function advanceReferral(referralId) {
    const referral = findReferral(referralId);
    if (!referral) return;
    const transitions = { Queued: 'Sent', Sent: 'Delivered', Delivered: 'Acknowledged' };
    const next = transitions[referral.deliveryStatus];
    if (!next) return;
    referral.deliveryStatus = next;
    referral.attemptCount += next === 'Sent' ? 1 : 0;
    if (next === 'Sent') {
      referral.sentAt = new Date().toISOString();
      referral.externalReference = `DEMO-${referral.id}`;
    }
    notify(`${referral.id} moved to ${next}. This is a local simulation only.`, 'success');
    renderApp();
  }

  function failReferral(referralId) {
    const referral = findReferral(referralId);
    if (!referral || !['Queued', 'Sent'].includes(referral.deliveryStatus)) return;
    referral.deliveryStatus = 'Failed';
    notify(`${referral.id} marked Failed in the demo. No real delivery was attempted.`, 'warning');
    renderApp();
  }

  function retryReferral(referralId) {
    const referral = findReferral(referralId);
    if (!referral || referral.deliveryStatus !== 'Failed') return;
    referral.deliveryStatus = 'Queued';
    notify(`${referral.id} was returned to the demo queue. A real system would apply bounded retries and backoff.`, 'info');
    renderApp();
  }

  function findReferral(id) {
    for (const incident of state.incidents) {
      const referral = incident.referrals.find((item) => item.id === id);
      if (referral) return referral;
    }
    return null;
  }

  function openInstallDialog() {
    const dialog = document.getElementById('installDialog');
    const content = document.getElementById('installDialogContent');
    if (!dialog || !content) return;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    content.innerHTML = `<p class="eyebrow">Installable web app</p><h2 id="installTitle">Add iHelp to your device</h2>
      ${isIOS ? `<p>On iPhone or iPad, open this page in Safari, tap the <strong>Share</strong> button, choose <strong>Add to Home Screen</strong>, keep <strong>Open as Web App</strong> enabled if the option appears, then tap <strong>Add</strong>.</p><div class="notice notice-info">The install option is provided by Safari's Share menu; it may not appear in every in-app browser.</div>` : `<p>Use your browser's <strong>Install app</strong> or <strong>Add to Home screen</strong> option to place iHelp on your device.</p><div class="notice notice-info">For installation, open iHelp over HTTPS. On supported browsers, an install prompt may appear automatically.</div>`}
      <p class="hint">iHelp is a Progressive Web App demo. It can cache its app shell for offline opening, but reports and credentials are not stored offline.</p>
      <div class="dialog-actions"><button type="button" class="primary-button" data-action="close-install">Got it</button></div>`;
    applyLanguage(content);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  async function installApp() {
    if (state.installPrompt) {
      state.installPrompt.prompt();
      try { await state.installPrompt.userChoice; } catch (_) { /* user dismissed */ }
      state.installPrompt = null;
      return;
    }
    openInstallDialog();
  }

  function handleAction(button) {
    const action = button.dataset.action;
    if (!action) return;
    switch (action) {
      case 'language':
        state.language = button.dataset.language === 'ar' ? 'ar' : 'en';
        applyLanguage();
        break;
      case 'start-urgent':
        state.page = 'urgent-report';
        state.urgentDraft = { category: '', description: '' };
        state.urgentFiles = [];
        state.urgentLocation = null;
        state.notice = null;
        renderApp();
        focusMainHeading();
        break;
      case 'urgent-back':
      case 'urgent-back-home':
        state.page = 'home';
        state.urgentDraft = { category: '', description: '' };
        state.urgentFiles = [];
        state.urgentLocation = null;
        state.notice = null;
        renderAuth();
        break;
      case 'select-urgent-category':
        state.urgentDraft.category = button.dataset.category || '';
        renderUrgentReport();
        root.querySelector(`[data-action="select-urgent-category"][data-category="${state.urgentDraft.category}"]`)?.focus({ preventScroll: true });
        break;
      case 'select-report-category':
        state.reportDraft.category = button.dataset.category || '';
        renderApp();
        root.querySelector(`[data-action="select-report-category"][data-category="${state.reportDraft.category}"]`)?.focus({ preventScroll: true });
        break;
      case 'urgent-use-location':
        startUrgentLocationRequest();
        break;
      case 'urgent-clear-location':
        state.urgentLocation = null;
        notify('Optional location removed. You can still submit the urgent report.', 'info');
        renderApp();
        break;
      case 'remove-urgent-file':
        state.urgentFiles.splice(Number(button.dataset.index), 1);
        renderApp();
        break;
      case 'auth-mode':
        state.authMode = button.dataset.mode === 'signup' ? 'signup' : 'signin';
        state.notice = null;
        renderAuth();
        break;
      case 'auth-method':
        state.authMethod = button.dataset.method === 'phone' ? 'phone' : 'email';
        renderAuth();
        break;
      case 'toggle-password': {
        state.showPassword = !state.showPassword;
        const passwordFields = [document.getElementById('authPassword'), document.getElementById('authConfirm')].filter(Boolean);
        passwordFields.forEach((field) => { field.type = state.showPassword ? 'text' : 'password'; });
        button.textContent = state.showPassword ? 'Hide' : 'Show';
        button.setAttribute('aria-label', state.showPassword ? 'Hide password' : 'Show password');
        document.getElementById('authPassword')?.focus();
        break;
      }
      case 'navigate':
        setPage(button.dataset.page || 'home');
        break;
      case 'install':
        installApp();
        break;
      case 'use-location':
        startLocationRequest();
        break;
      case 'toggle-manual':
        state.manualLocationOpen = !state.manualLocationOpen;
        renderApp();
        break;
      case 'save-manual-location':
        saveManualLocation();
        break;
      case 'clear-location':
        state.location = null;
        state.manualDraft = { latitude: '', longitude: '', accuracy: '' };
        notify('Incident location removed. You can add it again or submit for manual routing.', 'info');
        renderApp();
        break;
      case 'remove-file':
        state.selectedFiles.splice(Number(button.dataset.index), 1);
        renderApp();
        break;
      case 'open-incident':
        state.selectedIncidentId = button.dataset.id;
        state.page = 'detail';
        state.notice = null;
        renderApp();
        focusMainHeading();
        break;
      case 'advance-referral':
        advanceReferral(button.dataset.id);
        break;
      case 'fail-referral':
        failReferral(button.dataset.id);
        break;
      case 'retry-referral':
        retryReferral(button.dataset.id);
        break;
      case 'signout':
        state.currentUser = null;
        state.authMode = 'signin';
        state.authMethod = 'email';
        state.page = 'home';
        state.location = null;
        state.selectedFiles = [];
        state.reportDraft = { category: '', description: '', occurredAt: '', priority: 'Medium' };
        state.manualDraft = { latitude: '', longitude: '', accuracy: '' };
        state.pendingReport = null;
        state.duplicateCandidates = [];
        state.selectedIncidentId = null;
        state.notice = { message: 'You have signed out. Shared demo incidents remain available for another test account until the page is reloaded.', type: 'info' };
        renderAuth();
        break;
      case 'link-existing': {
        const id = button.dataset.id;
        document.getElementById('duplicateDialog')?.close();
        finalizeReport(id);
        break;
      }
      case 'create-new-anyway':
        document.getElementById('duplicateDialog')?.close();
        finalizeReport(null);
        break;
      case 'cancel-duplicate':
        document.getElementById('duplicateDialog')?.close();
        state.pendingReport = null;
        state.duplicateCandidates = [];
        notify('Review the report details before submitting.', 'info');
        renderApp();
        focusMainHeading();
        break;
      case 'close-install':
        document.getElementById('installDialog')?.close();
        break;
      default:
        break;
    }
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('[data-action]');
    if (button) handleAction(button);
  });

  root.addEventListener('submit', (event) => {
    if (event.target.id === 'authForm') {
      event.preventDefault();
      handleAuthSubmit(event.target);
    } else if (event.target.id === 'reportForm') {
      event.preventDefault();
      handleReportSubmit(event.target);
    } else if (event.target.id === 'urgentReportForm') {
      event.preventDefault();
      handleUrgentReportSubmit(event.target);
    }
  });

  function captureDraftField(target) {
    if (!target || !target.id) return;
    if (target.id === 'incidentCategory') state.reportDraft.category = target.value;
    if (target.id === 'urgentCategory') state.urgentDraft.category = target.value;
    if (target.id === 'incidentDescription') state.reportDraft.description = target.value;
    if (target.id === 'urgentDescription') state.urgentDraft.description = target.value;
    if (target.id === 'occurredAt') state.reportDraft.occurredAt = target.value;
    if (target.id === 'incidentPriority') state.reportDraft.priority = target.value;
    if (target.id === 'manualLatitude') state.manualDraft.latitude = target.value;
    if (target.id === 'manualLongitude') state.manualDraft.longitude = target.value;
    if (target.id === 'manualAccuracy') state.manualDraft.accuracy = target.value;
  }

  root.addEventListener('change', (event) => {
    captureDraftField(event.target);
    if (event.target.id === 'evidenceFiles') handleFileSelection(event.target);
    if (event.target.id === 'urgentEvidenceFiles') handleUrgentFileSelection(event.target);
  });

  root.addEventListener('input', (event) => {
    captureDraftField(event.target);
    if (event.target.id === 'authContact') state.authContactDrafts[state.authMethod] = event.target.value;
    if (event.target.id === 'authName') state.authNameDraft = event.target.value;
  });

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    state.installPrompt = event;
  });

  window.addEventListener('appinstalled', () => {
    state.installPrompt = null;
    notify('iHelp was installed on this device.', 'success');
    if (state.currentUser) renderApp();
  });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch((error) => console.warn('iHelp service worker registration failed:', error));
    });
  }

  renderAuth();
})();
