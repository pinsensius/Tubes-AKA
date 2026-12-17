import { useEffect, useState } from 'react';
import Papa from 'papaparse';
import type { Destination } from './types/graph';
import { RoutePlannerScreen } from './components/RoutePlannerScreen';
import { DatasetOverviewScreen } from './components/DatasetOverviewScreen';
import { ReachabilityScreen } from './components/ReachabilityScreen';
import { StepTraceScreen } from './components/StepTraceScreen';
import { BenchmarkScreen } from './components/BenchmarkScreen';

type ScreenKey = 'planner' | 'dataset' | 'reachability' | 'trace' | 'benchmark';

const MENU_TABS: Array<{ key: ScreenKey; label: string }> = [
  { key: 'planner', label: 'Perencana Rute' },
  { key: 'dataset', label: 'Daftar Destinasi' },
  { key: 'reachability', label: 'Jangkauan Wilayah' },
  { key: 'trace', label: 'Simulasi Langkah' },
  { key: 'benchmark', label: 'Uji Kompleksitas' },
];

export function App() {
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [activeScreen, setActiveScreen] = useState<ScreenKey>('planner');
  const [radiusKm, setRadiusKm] = useState<number>(15);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/tourism_with_id.csv')
      .then((res) => {
        if (!res.ok) throw new Error('File tourism_with_id.csv tidak ditemukan di folder public.');
        return res.text();
      })
      .then((csvText) => {
        Papa.parse<Record<string, string>>(csvText, {
          header: true,
          skipEmptyLines: true,
          complete: (parsed) => {
            const cleaned: Destination[] = parsed.data
              .map((row) => {
                const id = Number(row.Place_Id);
                let lat = Number(row.Lat);
                let long = Number(row.Long);

                if (!Number.isFinite(id) || !Number.isFinite(lat) || !Number.isFinite(long)) {
                  return null;
                }

                if (id === 9 && lat > 0) {
                  lat = -6.1246;
                  long = 106.8304;
                }

                return {
                  id,
                  name: row.Place_Name?.trim() || `Destinasi #${row.Place_Id}`,
                  city: row.City?.trim() || 'Lainnya',
                  category: row.Category?.trim() || 'Umum',
                  price: Number.isFinite(Number(row.Price)) ? Number(row.Price) : 0,
                  rating: Number.isFinite(Number(row.Rating)) ? Number(row.Rating) : 0,
                  lat,
                  long,
                };
              })
              .filter((item): item is Destination => item !== null);

            if (cleaned.length === 0) {
              setError('Data destinasi pada tourism_with_id.csv kosong atau tidak valid.');
              return;
            }
            setDestinations(cleaned);
          },
          error: (err: Error) => setError(`Gagal membaca CSV: ${err.message}`),
        });
      })
      .catch((err: Error) => setError(err.message));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-800">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-4">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Rute Paket Wisata Multi-Destinasi (DFS)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Tugas Besar Analisis Kompleksitas Algoritma (Kelompok TetaOmegaGama)
            </p>
          </div>

          <nav className="flex gap-1 overflow-x-auto -mb-px">
            {MENU_TABS.map((tab) => {
              const isActive = activeScreen === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveScreen(tab.key)}
                  className={`px-4 py-2.5 text-sm font-medium border-b-2 transition whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {error ? (
          <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        ) : destinations.length === 0 ? (
          <div className="py-24 text-center text-sm text-slate-500">
            Sedang memuat data tempat wisata...
          </div>
        ) : activeScreen === 'planner' ? (
          <RoutePlannerScreen
            destinations={destinations}
            radiusKm={radiusKm}
            onRadiusChange={setRadiusKm}
          />
        ) : activeScreen === 'dataset' ? (
          <DatasetOverviewScreen
            destinations={destinations}
            radiusKm={radiusKm}
            onRadiusChange={setRadiusKm}
          />
        ) : activeScreen === 'reachability' ? (
          <ReachabilityScreen
            destinations={destinations}
            radiusKm={radiusKm}
            onRadiusChange={setRadiusKm}
          />
        ) : activeScreen === 'trace' ? (
          <StepTraceScreen destinations={destinations} radiusKm={radiusKm} />
        ) : (
          <BenchmarkScreen destinations={destinations} />
        )}
      </main>
    </div>
  );
}

export default App;