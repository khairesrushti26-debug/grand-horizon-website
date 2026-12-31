const API_BASE =
  window.location.protocol === "file:"
    ? "http://127.0.0.1:5000"
    : window.HOTEL_API_BASE || "";

// Full 3D tilt effect
document.querySelectorAll(".tilt-3d").forEach((el) => {
  el.addEventListener("mousemove", (e) => {
    const r = el.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -10;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 10;
    el.style.transform = `perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(14px) scale3d(1.02,1.02,1.02)`;
  });
  el.addEventListener("mouseleave", () => {
    el.style.transform = "perspective(1400px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1,1,1)";
  });
});

// 3D scroll reveal
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal-3d").forEach((el) => observer.observe(el));

// Subtle 3D hero parallax on scroll
const hero = document.querySelector(".hero");
window.addEventListener("scroll", () => {
  if (!hero) return;
  const y = Math.min(window.scrollY, 600);
  hero.style.backgroundPosition = `center calc(50% + ${y * 0.18}px)`;
});

// Mobile menu toggle
const menuBtn = document.querySelector(".menu");
const nav = document.querySelector(".nav");
if (menuBtn && nav) {
  menuBtn.addEventListener("click", () => {
    const shown = nav.style.display === "flex";
    nav.style.display = shown ? "none" : "flex";
    nav.style.flexDirection = "column";
    nav.style.position = "absolute";
    nav.style.top = "82px";
    nav.style.left = "0";
    nav.style.right = "0";
    nav.style.background = "#191a17";
    nav.style.padding = "20px 7vw";
    nav.style.gap = "16px";
  });
}

// Booking modal & Flask SQLite backend
const modal = document.getElementById("bookingModal");
const openBtn = document.getElementById("openBookingBtn");
const closeBtn = document.getElementById("closeModalBtn");
const form = document.getElementById("reservationForm");
const statusEl = document.getElementById("modalStatus");
const roomSelect = document.getElementById("roomSelect");

function openModal(roomName) {
  if (roomName && roomSelect) roomSelect.value = roomName;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
  statusEl.textContent = "";
}
function closeModal() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

if (openBtn) openBtn.addEventListener("click", () => openModal());
if (closeBtn) closeBtn.addEventListener("click", closeModal);
modal?.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

document.querySelectorAll('a[href="#booking"]').forEach((link) => {
  if (!link.dataset.room) {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      openModal();
    });
  }
});

document.querySelectorAll("[data-room]").forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    openRoomDetail(link.dataset.room);
  });
});

form?.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.style.color = "#b7965f";
  statusEl.textContent = "Saving reservation...";
  const payload = Object.fromEntries(new FormData(form).entries());
  try {
    const res = await fetch(`${API_BASE}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const ct = res.headers.get("content-type") || "";
    const data = ct.includes("application/json") ? await res.json() : {};
    if (!res.ok) throw new Error(data.error || "Failed to save booking.");
    statusEl.style.color = "#1b5e20";
    statusEl.textContent = data.message;
    document.getElementById("checkinDisplay").textContent = payload.check_in;
    document.getElementById("checkoutDisplay").textContent = payload.check_out;
    document.getElementById("guestsDisplay").textContent = payload.guests;
    form.reset();
  } catch (err) {
    statusEl.style.color = "#b71c1c";
    statusEl.textContent =
      err instanceof TypeError
        ? "Server unreachable. Start Flask with: python app.py"
        : err.message || "Server unreachable.";
  }
});

const ROOM_DETAILS = {
  "Grand King Room": {
    tag: "01 — SIGNATURE",
    price: "₹12,500 / night",
    size: "480 sq.ft",
    guests: "2 Adults",
    view: "Courtyard & City",
    image: "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=85",
    description: "Warm oak finishes, custom Egyptian cotton linens, and a calm seating alcove designed for effortless city stays.",
    amenities: ["King-size plush bed", "Rainfall walk-in shower", "Complimentary breakfast", "High-speed Wi-Fi & espresso bar"],
  },
  "Panorama Suite": {
    tag: "02 — PREMIUM",
    price: "₹18,900 / night",
    size: "760 sq.ft",
    guests: "3 Guests",
    view: "Floor-to-Ceiling Skyline",
    image: "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1100&q=85",
    description: "Expansive corner suite with separate living lounge, dining nook, and sweeping sunset views across the skyline.",
    amenities: ["Separate living room", "Deep soaking marble tub", "Evening turndown service", "Lounge access & airport pickup"],
  },
  "Terrace Residence": {
    tag: "03 — SIGNATURE",
    price: "₹24,500 / night",
    size: "1,150 sq.ft",
    guests: "4 Guests",
    view: "Private Terrace & Pool",
    image: "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1100&q=85",
    description: "Our flagship residence featuring a private outdoor terrace, dedicated butler support, and bespoke wellness amenities.",
    amenities: ["Private sun terrace", "24-hour butler & concierge", "In-suite dining setup", "Complimentary spa credit"],
  },
};

const roomModal = document.getElementById("roomDetailModal");
const closeRoomModalBtn = document.getElementById("closeRoomModalBtn");
const bookThisRoomBtn = document.getElementById("bookThisRoomBtn");
let activeRoomName = "Grand King Room";

function openRoomDetail(roomName) {
  const info = ROOM_DETAILS[roomName] || ROOM_DETAILS["Grand King Room"];
  activeRoomName = roomName;
  document.getElementById("roomDetailImg").style.backgroundImage = `url('${info.image}')`;
  document.getElementById("roomDetailTag").textContent = info.tag;
  document.getElementById("roomDetailTitle").textContent = roomName;
  document.getElementById("roomDetailPrice").textContent = info.price;
  document.getElementById("roomDetailDesc").textContent = info.description;
  document.getElementById("roomDetailSize").textContent = info.size;
  document.getElementById("roomDetailGuests").textContent = info.guests;
  document.getElementById("roomDetailView").textContent = info.view;
  const list = document.getElementById("roomDetailAmenities");
  list.innerHTML = info.amenities.map((a) => `<li>${a}</li>`).join("");
  roomModal.classList.add("open");
  roomModal.setAttribute("aria-hidden", "false");
}

function closeRoomDetail() {
  roomModal.classList.remove("open");
  roomModal.setAttribute("aria-hidden", "true");
}

closeRoomModalBtn?.addEventListener("click", closeRoomDetail);
roomModal?.addEventListener("click", (e) => {
  if (e.target === roomModal) closeRoomDetail();
});
bookThisRoomBtn?.addEventListener("click", () => {
  closeRoomDetail();
  openModal(activeRoomName);
});
