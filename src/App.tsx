function App() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          Faza 1 • În dezvoltare
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
          DevizRapid
        </h1>
        <p className="mt-2 text-base text-slate-600">
          Aplicație mobile-first pentru generarea rapidă de oferte și devize PDF direct de pe telefon.
        </p>
        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">Faza 1: Motor de calcul activ</p>
          <p className="mt-1">
            Tipurile TypeScript stricte și logica de calcul (adaos ascuns, separare materiale și manoperă, TVA, rotunjire) sunt configurate și testate.
          </p>
        </div>
      </div>
    </main>
  );
}

export default App;
