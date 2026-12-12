import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

// TODO Phase 7: Login / Register / Dashboard / AddWebsite / WebsiteDetail pages.
// Structure is confirmed; components are added in Phase 7.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<div>UpWatch — skeleton (Phase 7 will add pages)</div>} />
      </Routes>
    </BrowserRouter>
  );
}