# منجز AI — خطوات رفع الموقع

1. اعمل حساب على github.com وارفع هالمجلد كمستودع جديد.
2. اعمل حساب على vercel.com (ببلاش)، واكبس Add New → Project واختار المستودع.
3. من console.anthropic.com اعمل API key، وحط حد صرف شهري (Spend limit).
4. بـ Vercel: Settings → Environment Variables → اسم المتغير ANTHROPIC_API_KEY والقيمة المفتاح. بعدين Redeploy.
5. اشتري دومين (مثلاً munjiz.ai أو munjizai.com) وربطه من Vercel → Settings → Domains.
6. للدفع: اعمل حساب Stripe أو PayPal، واعمل رابط دفع اشتراك شهري لكل خطة، وحط الروابط مكان أزرار الاشتراك بالملف index.html.
7. سجّل الموقع على Google Search Console ليظهر على جوجل.

ملاحظة: نظام تسجيل الدخول والتحقق من الاشتراك هو الخطوة الجاية.
