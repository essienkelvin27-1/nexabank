
const features = [
  { icon: "🛡️", title: "Security first", description: "Designed with security and privacy in mind." },
  { icon: "⚡", title: "Easy transfers", description: "Manage transfers between NexaBank accounts." },
  { icon: "🌍", title: "Multiple currencies", description: "Manage USD, EUR, GBP, CAD and more." },
  { icon: "💬", title: "Customer support", description: "Get help through your banking dashboard." },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b px-6 py-5 md:px-12">
        <a href="/" className="text-3xl font-extrabold tracking-tight">
          <span className="text-blue-600">N</span>exaBank
        </a>

        <div className="flex flex-wrap items-center gap-5 text-sm font-medium">
          <a href="#home" className="hover:text-blue-600">Home</a>
          <a href="#services" className="hover:text-blue-600">Services</a>
          <a href="#features" className="hover:text-blue-600">Features</a>
          <a href="#support" className="hover:text-blue-600">Support</a>
        </div>

        <div className="flex gap-3">
          <a href="/login" className="rounded-lg border border-blue-600 px-5 py-2.5 font-semibold text-blue-600">
            Login
          </a>
          <a href="/register" className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">
            Open Account
          </a>
        </div>
      </nav>

      <section id="home" className="grid items-center gap-12 bg-gradient-to-br from-blue-50 to-white px-6 py-20 md:grid-cols-2 md:px-16">
        <div>
          <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
            Welcome to NexaBank
          </span>

          <h1 className="mt-8 text-5xl font-extrabold leading-tight md:text-7xl">
            Bank smarter.
            <span className="block text-blue-600">Live better.</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
            A modern banking experience designed to make managing
            your money simpler, clearer and more convenient.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a href="/register" className="rounded-xl bg-blue-600 px-7 py-4 font-bold text-white shadow-lg hover:bg-blue-700">
              Open an account →
            </a>
            <a href="#features" className="rounded-xl border border-blue-600 px-7 py-4 font-bold text-blue-600 hover:bg-blue-50">
              Explore features
            </a>
          </div>
        </div>

        <div className="rounded-3xl bg-blue-600 p-8 text-white shadow-2xl">
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold">NexaBank</span>
            <span className="text-3xl">◈</span>
          </div>
          <p className="mt-12 text-sm text-blue-100">Your banking, organised</p>
          <h2 className="mt-2 text-4xl font-extrabold">One place.</h2>
          <h2 className="text-4xl font-extrabold">Multiple currencies.</h2>
          <div className="mt-10 grid grid-cols-3 gap-3">
            {["USD", "EUR", "GBP"].map((currency) => (
              <div key={currency} className="rounded-xl bg-white/15 p-4 text-center font-bold">
                {currency}
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-blue-100">
            A clearer way to manage your financial life.
          </p>
        </div>
      </section>

      <section id="features" className="px-6 py-16 md:px-16">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold">Banking made simpler</h2>
          <p className="mt-3 text-slate-600">Explore what NexaBank is being built to offer.</p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <div key={feature.title} className="rounded-2xl border border-slate-200 p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <span className="text-4xl">{feature.icon}</span>
              <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="services" className="bg-slate-50 px-6 py-16 text-center md:px-16">
        <h2 className="text-3xl font-extrabold">Your financial world, organised.</h2>
        <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-600">
          Our planned services include personal accounts, internal transfers,
          multi-currency account management and dedicated customer support.
        </p>
      </section>

      <footer id="support" className="bg-slate-950 px-6 py-10 text-center text-white">
        <h2 className="text-2xl font-bold">NexaBank</h2>
        <p className="mt-3 text-sm text-slate-400">
          Modern banking technology. Built with care.
        </p>
        <p className="mt-6 text-xs text-slate-500">
          Banking services are subject to regulatory approvals and availability.
        </p>
        <p className="mt-3 text-xs text-slate-500">© 2026 NexaBank. All rights reserved.</p>
      </footer>
    </main>
  );
}
