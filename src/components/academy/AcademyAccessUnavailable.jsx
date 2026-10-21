export default function AcademyAccessUnavailable() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-50 px-4 py-10 dark:bg-slate-950">
      <section
        role="alert"
        className="w-full max-w-lg rounded-2xl border border-amber-300 bg-white p-6 shadow-sm dark:border-amber-800 dark:bg-slate-900"
      >
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          We couldn’t verify your Academy access
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
          Academy services could not be reached, so your account role is still
          unknown. Check your connection and try again. You will not be sent to
          a different workspace while access cannot be verified.
        </p>
        <button
          className="button-primary mt-5"
          type="button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </section>
    </main>
  );
}
