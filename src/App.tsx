import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import FlashFlowLayout, { AppView } from "./components/layout/FlashFlowLayout";
import BodyChecker from "./features/firmware-checker/BodyChecker";
import Settings from "./features/settings/Settings";
import ManualLookupPanel from "./features/firmware-checker/ManualLookupPanel";

export interface CameraDevice {
  vendor_id: string;
  product_id: string;
  brand: string;
  model: string;
  manufacturer: string;
  connection_mode: string;
  supported: boolean;
}

function App() {
  const [activeView, setActiveView] = useState<AppView>("body");
  
  // STATE GLOBAL CHO USB
  const [isScanning, setIsScanning] = useState(false);
  const [usbError, setUsbError] = useState<string | null>(null);
  const [connectedCam, setConnectedCam] = useState<CameraDevice | null>(null);

  const usbStatus = isScanning ? 'scanning' : usbError ? 'error' : connectedCam ? 'connected' : 'idle';

  // HÀM QUÉT USB DÙNG CHUNG
  const handleScanUSB = async () => {
    if (isScanning) return;
    setIsScanning(true);
    setUsbError(null);
    setConnectedCam(null);

    try {
      const devices: CameraDevice[] = await invoke('scan_cameras');
      if (devices.length > 0) {
        setConnectedCam(devices[0]);
      } else {
        setUsbError('Không tìm thấy thiết bị. Hãy kiểm tra cáp.');
      }
    } catch (error) {
      setUsbError(String(error));
    } finally {
      setIsScanning(false);
    }
  };

  const renderContent = () => {
    switch (activeView) {
      case "body":
        return <BodyChecker 
                  isScanning={isScanning} 
                  usbError={usbError} 
                  connectedCam={connectedCam} 
                  onScan={handleScanUSB} 
                />;

      case "lookup":
        return <ManualLookupPanel />; // Mở khóa Tab Tra cứu tại đây

      case "settings":
      case "donate":
        return <Settings />;

      case "lens":
      case "flasher":
        return (
          <div className="flex h-64 w-full max-w-2xl items-center justify-center rounded-[28px] bg-white/10 backdrop-blur-md border border-white/20 text-2xl font-black text-slate-700 dark:text-slate-300 shadow-xl">
            Coming soon
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <FlashFlowLayout 
      activeView={activeView} 
      setActiveView={setActiveView}
      usbStatus={usbStatus}
      connectedCam={connectedCam}
    >
      {renderContent()}
    </FlashFlowLayout>
  );
}

export default App;