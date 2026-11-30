/** Start React only after Webpack has initialized asynchronous shared dependencies. */
import("./bootstrap").catch((error: unknown) => {
  console.error("Application bootstrap failed", error);
  const element = document.getElementById("root");
  if (element) {
    element.setAttribute("role", "alert");
    element.textContent = "The application could not start. Please reload the page.";
  }
});
