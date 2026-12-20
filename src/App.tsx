import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CalendarPage } from './pages/CalendarPage';
import { CreatorStudio } from './pages/CreatorStudio';
import { GreetingView } from './pages/GreetingView';
import { LiveWishesPage } from './pages/LiveWishesPage';
import { LocalDirectoryPage } from './pages/LocalDirectoryPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreatorStudio />} />
        <Route path="/g/:id" element={<GreetingView />} />
        <Route path="/wishes" element={<LiveWishesPage />} />
        <Route path="/wishes/:id" element={<LiveWishesPage />} />
        <Route path="/xmas" element={<LiveWishesPage />} />
        <Route path="/xmas/:id" element={<LiveWishesPage />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/local" element={<LocalDirectoryPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
