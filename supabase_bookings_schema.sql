-- Supabase (PostgreSQL) schema for bookings table

create table if not exists public.bookings (
    id uuid primary key default gen_random_uuid(),
    created_at timestamp with time zone default now(),
    date date not null,
    slot text not null,
    client_name text not null,
    client_phone text not null,
    status text not null check (status in ('booked', 'blocked')),
    reminder_sent boolean not null default false,
    user_id uuid references auth.users(id) on delete cascade
);

-- Index for faster lookup by date and slot
create index if not exists bookings_date_slot_idx on public.bookings(date, slot);
