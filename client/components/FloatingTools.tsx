import { AccessibilityPanel } from "./AccessibilityPanel";
import { ChatAssistant } from "./ChatAssistant";
import "./floating-tools.css";

/** Fixed bottom-right on every page: accessibility settings above, the chat assistant below. */
export function FloatingTools() {
  return (
    <div className="ft">
      <AccessibilityPanel />
      <ChatAssistant />
    </div>
  );
}
