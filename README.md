# لَمّة | LAMMA

تطبيق غرف دردشة كتابية باللغة العربية، بواجهة سوداء وذهبية.

## التقنيات
- React + Vite
- Supabase Auth
- Supabase Database + Realtime
- واجهة متجاوبة قابلة للتغليف كتطبيق Android

## الإعداد
1. أنشئ مشروع Supabase.
2. نفّذ محتوى `supabase/schema.sql` في SQL Editor.
3. انسخ `.env.example` إلى `.env` وأدخل رابط المشروع ومفتاح anon/public.
4. شغّل `npm install` ثم `npm run dev`.

## البناء
`npm run build`

لا تضع مفتاح `service_role` داخل تطبيق المتصفح. استخدم مفتاح anon/public فقط مع سياسات RLS.
