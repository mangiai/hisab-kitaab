-- System categories (Kepto-style + Hisab Kitaab slugs)
insert into public.categories (user_id, slug, name_en, icon, is_income, sort_order)
select v.*
from (
  values
    (null::uuid, 'family-support', 'Family Support', '🏠', false, 10),
    (null::uuid, 'food', 'Food & Dining', '🍔', false, 20),
    (null::uuid, 'fuel', 'Transport', '🚗', false, 30),
    (null::uuid, 'bills', 'Utilities', '💡', false, 40),
    (null::uuid, 'health', 'Health', '🏥', false, 50),
    (null::uuid, 'education', 'Learning', '📚', false, 60),
    (null::uuid, 'entertainment', 'Entertainment', '🎬', false, 70),
    (null::uuid, 'charity', 'Charity', '🤲', false, 80),
    (null::uuid, 'fees', 'Bank Charges', '🏦', false, 90),
    (null::uuid, 'investment', 'Savings & Investments', '📈', false, 100),
    (null::uuid, 'shopping', 'Shopping', '🛍️', false, 110),
    (null::uuid, 'transfer', 'Personal Transfers', '↔️', false, 120),
    (null::uuid, 'other', 'Miscellaneous', '📦', false, 130),
    (null::uuid, 'salary', 'Salary', '💰', true, 200),
    (null::uuid, 'remittance', 'Remittance', '✈️', true, 210),
    (null::uuid, 'other-income', 'Other Income', '💵', true, 220)
) as v(user_id, slug, name_en, icon, is_income, sort_order)
where not exists (
  select 1 from public.categories c where c.user_id is null and c.slug = v.slug
);
