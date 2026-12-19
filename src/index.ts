import { connect } from "./feed";

// Load the market before the app. The build preloads the app's modules while
// the feed connects, and they run once the tape exists.
void connect().then(() => import("./main"));
