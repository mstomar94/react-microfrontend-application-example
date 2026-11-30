import { mount } from "./mount";

const element = document.getElementById("app1");
if (!element) throw new Error("Missing #app1 mount target");
const unmount = mount(element);

// Release the React root before Webpack replaces this bootstrap module.
if (module.hot) module.hot.dispose(unmount);
