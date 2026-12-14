import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Christmas3DExperience } from './pages/Christmas3DExperience';
import { CreatorStudio } from './pages/CreatorStudio';
import { GreetingView } from './pages/GreetingView';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CreatorStudio />} />
        <Route path="/g/:id" element={<GreetingView />} />
        <Route path="/xmas" element={<Christmas3DExperience />} />
        <Route path="/xmas/:id" element={<Christmas3DExperience />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
