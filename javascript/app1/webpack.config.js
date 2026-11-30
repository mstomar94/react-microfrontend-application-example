const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const { ModuleFederationPlugin } = require("webpack/").container;

/** Keep runtime identity, shared React contracts, and remote assets local to this build. */
module.exports = {
  output: {
    path: path.join(__dirname, "/dist"),
    filename: "bundle.js",
    uniqueName: "javascript_app1",
    publicPath: "auto",
    chunkLoadTimeout: 15000,
  },
  plugins: [
    new ModuleFederationPlugin({
      name: "App1",
      shared: {
        react: { singleton: true, requiredVersion: "^18.2.0" },
        "react-dom": { singleton: true, requiredVersion: "^18.2.0" },
        "react-dom/client": { singleton: true, requiredVersion: "^18.2.0", packageName: "react-dom" },
      },
      filename: "remoteEntry.js",
      exposes: {
        "./root": "./src/mount",
        "./ChildComp": "./src/ChildComp",
      },
    }),
    new HtmlWebpackPlugin({
      template: "src/index.html",
    }),
  ],
  devServer: {
    port: 3001,
  },
  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: {
          loader: "babel-loader",
        },
      },
      {
        test: /\.(sa|sc|c)ss$/,
        use: ["style-loader", "css-loader", "sass-loader"],
      },
      {
        test: /\.(png|woff|woff2|eot|ttf|svg)$/,
        loader: "url-loader",
        options: { limit: false },
      },
    ],
  },
};
