-- ExpatBase: publish profile Svet-financii.sk – Adrián & Karin Túry (status approved, Founding Partner)
-- Run once in Supabase → SQL Editor. Safe to re-run: it skips if the email already exists.
insert into public.businesses
  (id, name, category, subcategories, contact_name, email, phone, address, district, description, tagline, about, english_speaking, languages, plan, status, website, social_links, logo_url, cover_url, gallery)
select
  gen_random_uuid(), name, category, subcategories, contact_name, email, phone, address, district, description, tagline, about, english_speaking, languages, plan, status, website, social_links, logo_url, cover_url, gallery
from jsonb_populate_record(null::public.businesses, $json${
  "name": "Svet-financii.sk – Adrián & Karin Túry",
  "category": "Banks & Finance",
  "subcategories": [
    "Financial Advisor",
    "Mortgage Advisor",
    "Insurance Broker"
  ],
  "contact_name": "Adrián Túry",
  "email": "turyadrian@ovbmail.eu",
  "phone": "+421 917 976 053",
  "address": null,
  "district": "Bratislava-wide",
  "description": "Financial advisors in Bratislava: mortgage, family protection and investing. The first meeting is free.",
  "tagline": "Financial advisors in Bratislava: mortgage, family protection and investing. The first meeting is free.",
  "about": "Housing in Bratislava is expensive, so with a mortgage every tenth of a percentage point of interest and a correctly set instalment matter. We compare bank offers and set up your finances so that you still have a reserve left.\n\nMortgage and housing: we calculate how much you can borrow, compare bank offers and arrange the mortgage from the application to the land registry. We can arrange a mortgage for a property anywhere in Slovakia.\n\nProtecting the family income: we set up insurance so that the family can manage the instalments even in case of illness or injury.\n\nInvesting and children: regular investing and saving for children with a plan you understand. We also help with retirement, contract reviews and property, car and travel insurance.\n\nIn Bratislava we meet at the OVB office or anywhere that suits you: in person in Bratislava and the surrounding area, for example in a café or at your home, or online via video call. The first meeting usually takes an hour and is free.\n\nWe are a team of financial intermediaries within the structure of OVB Allfinanz Slovensko, a. s.",
  "english_speaking": true,
  "languages": [
    "Slovak",
    "English"
  ],
  "plan": "founding",
  "status": "approved",
  "website": "https://www.svet-financii.sk/",
  "social_links": null,
  "logo_url": "https://www.svet-financii.sk/wp-content/uploads/2026/10/svetfinancii-ikona-300x300.png",
  "cover_url": null,
  "gallery": [
    "https://www.svet-financii.sk/wp-content/uploads/2026/10/Adrian-Tury-opt.jpg",
    "https://www.svet-financii.sk/wp-content/uploads/2026/01/Karin-Ruzovicova.jpeg"
  ]
}$json$::jsonb)
where not exists (select 1 from public.businesses where email = 'turyadrian@ovbmail.eu')
returning id, name, status;
