"use client";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/utils/supabaseClient";

const startHour = 6;
const endHour = 20;
const slotInterval = 30; // minut

function formatDate(date: Date): string {
  const days = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];
  const day = days[date.getDay()];
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  return `${day} ${d}.${m}.${y}`;
}

function generateSlots() {
  const slots = [];
  for (let h = startHour; h < endHour; h++) {
    slots.push(`${h.toString().padStart(2, "0")}:00`);
    slots.push(`${h.toString().padStart(2, "0")}:30`);
  }
  slots.push(`${endHour}:00`);
  return slots;
}

const timeSlots = generateSlots();

export default function DailyPlanMobile() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [modalSlot, setModalSlot] = useState<string | null>(null);
  const [modalBooking, setModalBooking] = useState<Booking | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const nameInputRef = useRef<HTMLInputElement>(null);
  // Focus na telefon po otevření modalu
  useEffect(() => {
    if (modalSlot && nameInputRef.current) {
      nameInputRef.current.focus();
    }
  }, [modalSlot]);
  type Booking = {
    slot: string;
    status: string;
    client_name?: string;
    client_phone?: string;
  };
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Získání aktuálního data podle vybraného dne
  function getSelectedDate() {
    return selectedDate.toISOString().slice(0, 10);
  }

  function goToPreviousDay() {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
  }

  function goToNextDay() {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
  }

  function goToToday() {
    setSelectedDate(new Date());
  }

  // Načtení rezervací při změně dne
  useEffect(() => {
    async function fetchBookings() {
      setLoading(true);
      setError(null);
      const date = getSelectedDate();
      const { data, error } = await supabase
        .from("bookings")
        .select("slot, status, client_name, client_phone")
        .eq("date", date);
      if (error) setError(error.message);
      setBookings(data || []);
      setLoading(false);
    }
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  function getSlotStatus(slot: string) {
    const found = bookings.find((b) => b.slot === slot);
    if (found) return found;
    return null;
  }

  function handleSlotClick(slot: string) {
    const status = getSlotStatus(slot);
    setModalSlot(slot);
    setModalBooking(status && status.status === "booked" ? status : null);
    if (!status) {
      setClientName("");
      setClientPhone("");
    } else if (status.status === "booked") {
      setClientName(status.client_name || "");
      setClientPhone(status.client_phone || "");
    }
  }

  async function handleModalSubmit(e: React.FormEvent) {
    e.preventDefault();
    const date = getSelectedDate();
    const { error } = await supabase.from("bookings").insert({
      date,
      slot: modalSlot,
      client_name: clientName,
      client_phone: clientPhone,
      status: "booked",
      reminder_sent: false,
    });
    if (error) {
      setError(error.message);
    } else {
      setModalSlot(null);
      setClientName("");
      setClientPhone("");
      // Refresh slotů
      const { data } = await supabase
        .from("bookings")
        .select("slot, status, client_name, client_phone")
        .eq("date", date);
      setBookings(data || []);
    }
  }

  return (
    <div className="w-full max-w-md mx-auto p-2">
      {loading && <div className="text-center"></div>}
      {error && <div className="text-center text-red-500 py-2">{error}</div>}
      {/* Výběr data */}
      <div className="flex items-center justify-between mb-4 gap-2">
        <button
          onClick={goToPreviousDay}
          className="px-4 py-2 rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 font-semibold"
        >
          ←
        </button>
        <div className="flex flex-col items-center gap-1 flex-1">
          <div className="text-lg font-bold text-gray-800">
            {formatDate(selectedDate)}
          </div>
          <input
            type="date"
            value={getSelectedDate()}
            onChange={(e) => setSelectedDate(new Date(e.target.value))}
            className="text-xs border rounded px-2 py-1 text-center cursor-pointer hover:bg-gray-50"
          />
        </div>
        <button
          onClick={goToNextDay}
          className="px-4 py-2 rounded-lg bg-blue-100 text-blue-700 hover:bg-blue-200 font-semibold"
        >
          →
        </button>
      </div>
      <button
        onClick={goToToday}
        className="w-full mb-4 py-2 text-sm rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
      >
        Dnes
      </button>

      {/* Grid slotů */}
      <div className="grid grid-cols-2 gap-3">
        {timeSlots.map((slot) => {
          const status = getSlotStatus(slot);
          return (
            <button
              key={slot}
              className={`relative flex flex-col items-center justify-center h-20 rounded-xl border-2 text-lg font-bold transition-colors
                ${
                  !status
                    ? "border-green-500 text-green-700 bg-white hover:bg-green-50"
                    : "border-red-500 text-red-700 bg-red-100 cursor-not-allowed"
                }
              `}
              // disabled={!!status}
              onClick={() => handleSlotClick(slot)}
            >
              {slot}
              {status && status.status === "booked" && (
                <>
                  {status.client_name && (
                    <span className="text-xs font-normal mt-1 block">
                      {status.client_name}
                    </span>
                  )}
                  {status.client_phone && (
                    <span className="text-xs text-gray-500 block">
                      {status.client_phone}
                    </span>
                  )}
                </>
              )}
            </button>
          );
        })}
      </div>

      {/* Modální dialog */}
      {modalSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl p-6 w-80 flex flex-col gap-3 shadow-lg">
            <h2 className="text-lg font-bold mb-2">Rezervace {modalSlot}</h2>
            {modalBooking ? (
              <form
                className="flex flex-col gap-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  // Uložit změny
                  await supabase
                    .from("bookings")
                    .update({
                      client_name: clientName,
                      client_phone: clientPhone,
                    })
                    .eq("date", getSelectedDate())
                    .eq("slot", modalSlot);
                  setModalSlot(null);
                  setModalBooking(null);
                  // Refresh slotů
                  const { data } = await supabase
                    .from("bookings")
                    .select("slot, status, client_name, client_phone")
                    .eq("date", getSelectedDate());
                  setBookings(data || []);
                }}
              >
                <input
                  ref={nameInputRef}
                  className="border rounded px-3 py-2"
                  placeholder="Jméno klienta"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
                <input
                  className="border rounded px-3 py-2"
                  placeholder="Telefon"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                />
                <div className="flex flex-col mt-2 gap-3">
                  <a
                    href={`sms:${clientPhone}?body=Vaše%20rezervace%20je%20dnes%20ve%20${modalSlot}.`}
                    className="px-3 py-1 text-sm rounded bg-blue-100 text-blue-700 border border-blue-300 hover:bg-blue-200 self-start"
                  >
                    Poslat SMS připomínku
                  </a>
                  <a
                    href="#"
                    className="text-xs text-red-500 underline hover:text-red-700 self-start"
                    onClick={async (e) => {
                      e.preventDefault();
                      if (confirm("Opravdu chcete odebrat tuto rezervaci?")) {
                        await supabase
                          .from("bookings")
                          .delete()
                          .eq("date", getSelectedDate())
                          .eq("slot", modalSlot);
                        setModalSlot(null);
                        setModalBooking(null);
                        // Refresh slotů
                        const { data } = await supabase
                          .from("bookings")
                          .select("slot, status, client_name, client_phone")
                          .eq("date", getSelectedDate());
                        setBookings(data || []);
                      }
                    }}
                  >
                    Odebrat rezervaci
                  </a>
                </div>
                <button
                  type="submit"
                  className="mt-2 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
                >
                  Uložit změny
                </button>
                <button
                  type="button"
                  className="py-2 rounded bg-gray-200 hover:bg-gray-300"
                  onClick={() => {
                    setModalSlot(null);
                    setModalBooking(null);
                  }}
                >
                  Zavřít
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleModalSubmit}
                className="flex flex-col gap-3"
              >
                <input
                  ref={nameInputRef}
                  className="border rounded px-3 py-2"
                  placeholder="Jméno klienta"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                />
                <input
                  className="border rounded px-3 py-2"
                  placeholder="Telefon"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  required
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    className="flex-1 py-2 rounded bg-gray-200 hover:bg-gray-300"
                    onClick={() => setModalSlot(null)}
                  >
                    Zrušit
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
                  >
                    Rezervovat
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
