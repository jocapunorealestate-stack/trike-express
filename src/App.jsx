import React, { useState, useEffect } from 'react';
import { initializeApp } from "firebase/app";
// Fix: Import initializeFirestore instead of getFirestore for StackBlitz
import { initializeFirestore, collection, addDoc, onSnapshot, doc, updateDoc, serverTimestamp, setDoc, query, orderBy } from "firebase/firestore";
import { MapPin, Users, Clock, Settings, ShieldCheck, User, Car, Lock, Camera, CheckCircle, ArrowLeft, Download, Wallet } from 'lucide-react';

// 1. Initialize Firebase with YOUR exact keys
const firebaseConfig = {
  apiKey: "AIzaSyDlTlIbRG6Ip1krD2b9Hn1mYkZk0c6N5BgI",
  authDomain: "trike-express.firebaseapp.com",
  projectId: "trike-express",
  storageBucket: "trike-express.firebasestorage.app",
  messagingSenderId: "128895658792",
  appId: "1:128895658792:web:2ed49060a011b652397e1d",
  measurementId: "G-NL81B5HS8Z"
};

const app = initializeApp(firebaseConfig);
// ERROR FIX: Force "long polling" to prevent network blocks in WebContainers/StackBlitz
const db = initializeFirestore(app, { experimentalForceLongPolling: true });

export default function App() {
  const [view, setView] = useState('home'); // home, passenger, driver, operator
  const [modal, setModal] = useState({ show: false, message: '', title: '' });
  const [businessPermit, setBusinessPermit] = useState('DTI: 1234567 | Mayor\'s Permit: 2026-001 | Victorias City');
  
  // Real-time State
  const [activeTrips, setActiveTrips] = useState([]);
  const [completedTrips, setCompletedTrips] = useState([]);
  
  const showModal = (title, message) => setModal({ show: true, title, message });

  // Fetch trips and settings from Firebase in real-time
  useEffect(() => {
    // Listen to Trips
    const q = query(collection(db, "trips"), orderBy("createdAt", "desc"));
    const unsubscribeTrips = onSnapshot(q, (snapshot) => {
      const tripsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setActiveTrips(tripsData.filter(t => t.status === 'pending' || t.status === 'accepted'));
      setCompletedTrips(tripsData.filter(t => t.status === 'completed'));
    });

    // Listen to Settings (for Business Permit)
    const unsubscribeSettings = onSnapshot(doc(db, "settings", "general"), (doc) => {
      if (doc.exists() && doc.data().permit) {
        setBusinessPermit(doc.data().permit);
      }
    });

    return () => {
      unsubscribeTrips();
      unsubscribeSettings();
    };
  }, []);

  // --- PASSENGER LOGIC ---
  const [booking, setBooking] = useState({ pickup: '', dropoff: '', passengers: 1, payment: 'Cash' });
  const [myTripId, setMyTripId] = useState(null);

  const handleBookRide = async () => {
    if (!booking.pickup || !booking.dropoff) {
      showModal("Missing Info", "Please enter both pickup and dropoff locations.");
      return;
    }
    const fare = 20 + ((booking.passengers - 1) * 10);
    try {
      const docRef = await addDoc(collection(db, "trips"), {
        pickup: booking.pickup,
        dropoff: booking.dropoff,
        passengers: booking.passengers,
        payment: booking.payment,
        fare: fare,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setMyTripId(docRef.id);
      showModal("Finding Driver", "Your request has been sent to nearby drivers in Victorias!");
    } catch (e) {
      showModal("Error", "Could not connect to database. Check internet.");
    }
  };

  // --- DRIVER LOGIC ---
  const [driverOnline, setDriverOnline] = useState(false);
  const [currentJob, setCurrentJob] = useState(null);

  const acceptRide = async (trip) => {
    try {
      await updateDoc(doc(db, "trips", trip.id), { status: 'accepted', driverName: 'Driver 143' });
      setCurrentJob(trip);
    } catch (e) {
      showModal("Error", "Could not accept ride.");
    }
  };

  const finishRide = async () => {
    try {
      await updateDoc(doc(db, "trips", currentJob.id), { status: 'completed' });
      showModal("Payment Collected", `₱${currentJob.fare} added to your earnings.`);
      setCurrentJob(null);
    } catch (e) {
      showModal("Error", "Could not complete ride.");
    }
  };

  // --- UI COMPONENTS ---
  const CustomModal = () => {
    if (!modal.show) return null;
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-xl">
          <h3 className="text-xl font-bold mb-2 text-gray-800">{modal.title}</h3>
          <p className="text-gray-600 mb-6">{modal.message}</p>
          <button onClick={() => setModal({ show: false })} className="bg-blue-600 text-white px-6 py-2 rounded-full font-bold w-full">OK</button>
        </div>
      </div>
    );
  };

  const HomeView = () => (
    <div className="flex flex-col min-h-screen bg-gray-50 text-gray-800">
      <div className="bg-yellow-400 text-yellow-900 text-center py-2 font-bold text-sm tracking-widest shadow-sm">
        ⚠️ PILOT RUN UNTIL MAY 25, 2026 ⚠️
      </div>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-24 h-24 bg-blue-600 text-white rounded-3xl flex items-center justify-center mb-6 shadow-lg">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {/* Front Wheel */}
            <circle cx="19" cy="16" r="3" />
            {/* Rear Wheel / Sidecar */}
            <circle cx="6" cy="16" r="3" />
            {/* Frame Base */}
            <path d="M6 16h13" />
            {/* Fork & Handlebars */}
            <path d="M19 16l-3-9h-3" />
            {/* Sidecar Cabin */}
            <path d="M3 16V9a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v7" />
            <path d="M3 12h9" />
          </svg>
        </div>
        <h1 className="text-4xl font-extrabold text-blue-900 mb-2">Trike Express</h1>
        <p className="text-gray-500 mb-10">Victorias City's Premier Ride-Hailing Service</p>

        <div className="w-full max-w-sm space-y-4">
          <button onClick={() => setView('passenger')} className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold text-lg shadow-md hover:bg-blue-700 transition">
            I am a Passenger
          </button>
          <button onClick={() => setView('driver')} className="w-full bg-white text-blue-600 border-2 border-blue-600 py-4 rounded-xl font-bold text-lg shadow-sm hover:bg-blue-50 transition">
            I am a Driver
          </button>
          <button onClick={() => setView('operator')} className="w-full bg-gray-200 text-gray-700 py-4 rounded-xl font-bold text-lg shadow-sm hover:bg-gray-300 transition mt-4">
            Operator Admin
          </button>
        </div>
      </div>
      <div className="py-4 text-center text-xs text-gray-400 px-4">
        {businessPermit}
      </div>
    </div>
  );

  const PassengerView = () => {
    const myTrip = activeTrips.find(t => t.id === myTripId);
    
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <button onClick={() => setView('home')} className="mb-4 flex items-center text-blue-600 font-bold">
          <ArrowLeft className="mr-2" /> Back
        </button>
        <div className="bg-white p-6 rounded-2xl shadow-sm mb-4">
          <h2 className="text-2xl font-bold mb-4">Where to?</h2>
          <div className="space-y-4">
            <input type="text" placeholder="Pickup Location (e.g. Public Market)" value={booking.pickup} onChange={e => setBooking({...booking, pickup: e.target.value})} className="w-full p-3 bg-gray-100 rounded-lg border-0 outline-none focus:ring-2 focus:ring-blue-500" />
            <input type="text" placeholder="Dropoff Location (e.g. City Mall)" value={booking.dropoff} onChange={e => setBooking({...booking, dropoff: e.target.value})} className="w-full p-3 bg-gray-100 rounded-lg border-0 outline-none focus:ring-2 focus:ring-blue-500" />
            
            <div className="flex justify-between items-center bg-gray-100 p-3 rounded-lg">
              <span className="font-semibold text-gray-600">Passengers</span>
              <div className="flex items-center space-x-4">
                <button onClick={() => setBooking({...booking, passengers: Math.max(1, booking.passengers - 1)})} className="bg-white w-8 h-8 rounded-full shadow text-blue-600 font-bold">-</button>
                <span className="font-bold">{booking.passengers}</span>
                <button onClick={() => setBooking({...booking, passengers: Math.min(4, booking.passengers + 1)})} className="bg-white w-8 h-8 rounded-full shadow text-blue-600 font-bold">+</button>
              </div>
            </div>

            <div className="flex space-x-2">
              <button onClick={() => setBooking({...booking, payment: 'Cash'})} className={`flex-1 py-2 rounded-lg font-bold border-2 ${booking.payment === 'Cash' ? 'border-blue-600 bg-blue-50 text-blue-600' : 'border-gray-200 text-gray-500'}`}>Cash</button>
              <button onClick={() => setBooking({...booking, payment: 'GCash'})} className={`flex-1 py-2 rounded-lg font-bold border-2 ${booking.payment === 'GCash' ? 'border-blue-600 bg-blue-50 text-blue-600' : 'border-gray-200 text-gray-500'}`}>GCash</button>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-xl text-center">
              <p className="text-sm text-blue-600 font-semibold">Estimated Fare</p>
              <p className="text-3xl font-black text-blue-900">₱{20 + ((booking.passengers - 1) * 10)}</p>
            </div>

            <button onClick={handleBookRide} disabled={!!myTrip} className={`w-full py-4 rounded-xl font-bold text-lg shadow-md transition ${myTrip ? 'bg-gray-400 text-white' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
              {myTrip ? 'Connecting to Driver...' : 'Confirm Booking'}
            </button>
          </div>
        </div>

        {myTrip && (
          <div className="bg-green-50 border-2 border-green-500 p-4 rounded-xl text-center animate-pulse">
            <h3 className="font-bold text-green-800 text-lg">
              {myTrip.status === 'accepted' ? 'Driver is on the way!' : 'Looking for drivers...'}
            </h3>
            {myTrip.status === 'accepted' && <p className="text-green-700 mt-2">Driver Name: {myTrip.driverName}</p>}
          </div>
        )}
      </div>
    );
  };

  const DriverView = () => {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="bg-blue-800 text-white p-4 pt-8 pb-6 rounded-b-3xl shadow-lg">
          <button onClick={() => setView('home')} className="mb-4 flex items-center text-blue-200 font-bold">
            <ArrowLeft className="mr-2" /> Back
          </button>
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">Driver Dashboard</h2>
              <p className="text-blue-200">Body No. 143</p>
            </div>
            <button onClick={() => setDriverOnline(!driverOnline)} className={`px-6 py-2 rounded-full font-bold text-sm shadow-md transition ${driverOnline ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'}`}>
              {driverOnline ? 'ONLINE' : 'OFFLINE'}
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {currentJob ? (
            <div className="bg-white border-2 border-blue-500 p-6 rounded-2xl shadow-lg">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-black text-blue-900">ACTIVE RIDE</h3>
                <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-bold">{currentJob.payment}</span>
              </div>
              <div className="space-y-3 mb-6">
                <div className="flex items-center"><MapPin className="text-green-500 mr-3" /> <span className="font-semibold">{currentJob.pickup}</span></div>
                <div className="flex items-center"><MapPin className="text-red-500 mr-3" /> <span className="font-semibold">{currentJob.dropoff}</span></div>
                <div className="flex items-center"><Users className="text-blue-500 mr-3" /> <span>{currentJob.passengers} Passenger(s)</span></div>
                <div className="flex items-center"><Wallet className="text-yellow-600 mr-3" /> <span className="text-xl font-bold text-green-600">₱{currentJob.fare}</span></div>
              </div>
              <button onClick={finishRide} className="w-full bg-green-500 text-white py-4 rounded-xl font-bold text-lg shadow-md hover:bg-green-600">
                Finish Trip & Collect Payment
              </button>
            </div>
          ) : (
            driverOnline && activeTrips.filter(t => t.status === 'pending').map(trip => (
              <div key={trip.id} className="bg-white p-5 rounded-2xl shadow-sm border-l-4 border-blue-500">
                <p className="text-xs font-bold text-gray-400 mb-2">NEW RIDE REQUEST</p>
                <div className="font-bold text-lg mb-1">{trip.pickup} ➔ {trip.dropoff}</div>
                <div className="text-gray-500 mb-4">{trip.passengers} Pax • {trip.payment} • <span className="text-green-600 font-bold">₱{trip.fare}</span></div>
                <button onClick={() => acceptRide(trip)} className="w-full bg-blue-600 text-white py-3 rounded-lg font-bold">Accept Ride</button>
              </div>
            ))
          )}

          {!driverOnline && (
            <div className="text-center p-8 text-gray-500">Go online to receive ride requests.</div>
          )}
        </div>
      </div>
    );
  };

  const OperatorView = () => {
    const totalFees = completedTrips.length * 5; // ₱5 app fee per trip

    const updatePermit = async () => {
      try {
        await setDoc(doc(db, "settings", "general"), { permit: businessPermit });
        showModal("Saved", "Business permit updated for all users.");
      } catch (e) {
        showModal("Error", "Could not save settings.");
      }
    };

    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <button onClick={() => setView('home')} className="mb-4 flex items-center text-blue-600 font-bold">
          <ArrowLeft className="mr-2" /> Back to App
        </button>
        <h2 className="text-3xl font-extrabold text-blue-900 mb-6">Operator Admin</h2>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl shadow-sm text-center">
            <p className="text-sm text-gray-500 font-bold mb-1">Total Trips</p>
            <p className="text-3xl font-black text-blue-600">{completedTrips.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm text-center">
            <p className="text-sm text-gray-500 font-bold mb-1">App Fees Due</p>
            <p className="text-3xl font-black text-green-600">₱{totalFees}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm mb-6">
          <h3 className="font-bold text-lg mb-4 flex items-center"><Lock className="mr-2" /> App Settings</h3>
          <label className="block text-sm font-semibold text-gray-600 mb-2">Footer Business Permit Text</label>
          <input 
            type="text" 
            value={businessPermit} 
            onChange={(e) => setBusinessPermit(e.target.value)}
            className="w-full p-3 bg-gray-100 rounded-lg mb-4"
          />
          <button onClick={updatePermit} className="bg-gray-800 text-white px-4 py-2 rounded-lg font-bold text-sm">Save Text</button>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm">
          <h3 className="font-bold text-lg mb-4 flex items-center"><Clock className="mr-2" /> Live Trip Logs</h3>
          <div className="space-y-3">
            {completedTrips.map(trip => (
              <div key={trip.id} className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="font-bold text-sm">{trip.pickup} ➔ {trip.dropoff}</p>
                  <p className="text-xs text-gray-500">Fare: ₱{trip.fare} • App Fee: ₱5</p>
                </div>
                <CheckCircle className="text-green-500" size={20} />
              </div>
            ))}
            {completedTrips.length === 0 && <p className="text-gray-500 text-sm">No completed trips yet.</p>}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="font-sans antialiased max-w-md mx-auto bg-white shadow-2xl min-h-screen relative overflow-hidden">
      <CustomModal />
      {view === 'home' && <HomeView />}
      {view === 'passenger' && <PassengerView />}
      {view === 'driver' && <DriverView />}
      {view === 'operator' && <OperatorView />}
    </div>
  );
}

