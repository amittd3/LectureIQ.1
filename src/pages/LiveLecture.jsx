
import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";

import {
  Camera,
  CameraOff,
  QrCode,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  endLecture,
  getRotatingQr,
  getTimetables,
  startLecture,
  verifyClassroomQr,
} from "../api/auth";

function LiveLecture() {
  const videoRef = useRef(null);
  const controlsRef = useRef(null);

  const [scannerActive, setScannerActive] = useState(false);
  const [scannedText, setScannedText] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [readyToScan, setReadyToScan] = useState(false);
  const [timetables, setTimetables] = useState([]);
  const [selectedTimetableId, setSelectedTimetableId] = useState("");
  const [activeLecture, setActiveLecture] = useState(null);
  const [rotatingQr, setRotatingQr] = useState(null);

  useEffect(() => {
    getTimetables()
      .then((rows) => setTimetables(rows))
      .catch((error) => setErrorMessage(error.message));
  }, []);

  const processPermanentQr = async (qrToken) => {
    if (!selectedTimetableId) {
      setErrorMessage("Select a scheduled timetable before scanning.");
      return;
    }
    try {
      await verifyClassroomQr({
        qr_token: qrToken,
        timetable_id: selectedTimetableId,
      });
      const lecture = await startLecture({
        timetable_id: selectedTimetableId,
        qr_token: qrToken,
      });
      setActiveLecture(lecture);
      setErrorMessage("");
      const qr = await getRotatingQr(lecture.lecture_id);
      setRotatingQr(qr);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  useEffect(() => {
    if (!activeLecture?.lecture_id) return undefined;
    const refresh = async () => {
      try {
        setRotatingQr(await getRotatingQr(activeLecture.lecture_id));
      } catch (error) {
        setErrorMessage(error.message);
      }
    };
    const interval = window.setInterval(refresh, 15000);
    return () => window.clearInterval(interval);
  }, [activeLecture]);

  const handleEndLecture = async () => {
    if (!activeLecture?.lecture_id) return;
    try {
      await endLecture(activeLecture.lecture_id);
      setActiveLecture(null);
      setRotatingQr(null);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const startScanner = async () => {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(
        "Camera access requires HTTPS. This phone is opening the site over plain HTTP. Open the deployed HTTPS website, then allow camera permission."
      );
      return;
    }

    try {
      setErrorMessage("");
      setScannedText("");
      setScannerActive(true);

      const reader = new BrowserMultiFormatReader();

      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result, error, controls) => {
          if (result) {
            const text = result.getText();
            setScannedText(text);
            setScannerActive(false);
            controls.stop();
            controlsRef.current = null;
            processPermanentQr(text);
          }
        }
      );

      controlsRef.current = controls;
    } catch (error) {
      setScannerActive(false);

      const cameraErrors = {
        NotAllowedError:
          "Camera permission was denied. Allow camera access for this site in your browser settings, then try again.",
        NotFoundError: "No camera was found on this device.",
        NotReadableError:
          "The camera is already in use by another app. Close that app and try again.",
      };
      setErrorMessage(
        cameraErrors[error?.name] ||
          "Unable to access the camera. Check your browser permissions and try again."
      );

      console.error("Camera error:", error);
    }
  };

  const stopScanner = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setScannerActive(false);
  };

  const resetScanner = () => {
    stopScanner();
    setScannedText("");
    setErrorMessage("");
  };

  useEffect(() => {
    return () => {
      controlsRef.current?.stop();
    };
  }, []);

  const returnToInstructions = () => {
    stopScanner();
    setScannedText("");
    setErrorMessage("");
    setReadyToScan(false);
  };

  if (!readyToScan) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
            <QrCode size={25} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Classroom check-in</h2>
            <p className="mt-1 text-sm text-slate-500">
              Review these steps before scanning your classroom QR code.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-green-100 p-3 text-green-600">
                <ShieldCheck size={23} />
              </div>
              <h3 className="font-bold text-slate-800">Check-in process</h3>
            </div>
            <ol className="mt-6 space-y-5">
              {[
                "Make sure you are in your assigned classroom.",
                "Check that the classroom QR code matches your location.",
                "Continue to the scanner and allow camera access.",
                "Hold the QR code inside the camera frame to scan it.",
              ].map((step, index) => (
                <li key={step} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                    {index + 1}
                  </span>
                  <span className="pt-1 text-sm leading-5 text-slate-600">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          <div className="space-y-5">
            <section className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
              <div className="flex items-center gap-2 text-orange-700">
                <AlertCircle size={20} />
                <h3 className="font-bold">Important notice</h3>
              </div>
              <p className="mt-2 text-sm leading-6 text-orange-800">
                Scan only the QR code assigned to your classroom. Check-in should
                be accepted only for an authenticated teacher with a matching
                timetable.
              </p>
            </section>

            <section className="rounded-2xl border border-blue-200 bg-blue-50 p-5">
              <h3 className="font-bold text-blue-800">Using a phone?</h3>
              <p className="mt-2 text-sm leading-6 text-blue-800">
                Camera access requires a secure HTTPS address. A local Wi-Fi
                address starting with http:// cannot access your camera.
              </p>
            </section>
          </div>
        </div>

        <label className="block rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-700">
          Scheduled timetable
          <select
            value={selectedTimetableId}
            onChange={(event) => setSelectedTimetableId(event.target.value)}
            className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3"
          >
            <option value="">Select a timetable</option>
            {timetables.map((timetable) => (
              <option key={timetable.timetable_id} value={timetable.timetable_id}>
                {timetable.subject} - {timetable.start_time} to {timetable.end_time}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          <Link
            to="/dashboard"
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft size={18} />
            Back to home
          </Link>
          <button
            type="button"
            onClick={() => setReadyToScan(true)}
            disabled={!selectedTimetableId}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            Continue to QR scanner
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Classroom QR Scanner</h2>
          <p className="mt-1 text-sm text-slate-500">
            Position your classroom QR code inside the camera frame.
          </p>
        </div>
        <button
          type="button"
          onClick={returnToInstructions}
          className="flex w-fit items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to instructions
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">

        {/* Scanner Section */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-600">
              <QrCode size={24} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-slate-800">
                Scan Classroom QR
              </h3>

              <p className="text-sm text-slate-500">
                Position the classroom QR code inside the camera frame.
              </p>
            </div>
          </div>

          {/* Camera Preview */}
          <div className="relative mt-6 overflow-hidden rounded-xl bg-slate-950">

            <video
              ref={videoRef}
              className="aspect-video w-full object-cover"
              muted
              playsInline
            />

            {!scannerActive && !scannedText && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white">
                <CameraOff size={48} className="text-slate-400" />

                <p className="mt-3 text-sm text-slate-300">
                  Camera is currently inactive
                </p>
              </div>
            )}

            {scannerActive && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="h-48 w-48 rounded-2xl border-4 border-blue-400 shadow-lg shadow-blue-500/30" />
              </div>
            )}

          </div>

          {/* Scanner Buttons */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">

            {!scannerActive ? (
              <button
                onClick={startScanner}
                disabled={Boolean(scannedText)}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Camera size={19} />
                Start Camera & Scan
              </button>
            ) : (
              <button
                onClick={stopScanner}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700"
              >
                <CameraOff size={19} />
                Stop Scanner
              </button>
            )}

            {scannedText && (
              <button
                onClick={resetScanner}
                className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw size={18} />
                Scan Again
              </button>
            )}

          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mt-5 flex items-start gap-3 rounded-lg bg-red-50 p-4 text-red-700">
              <AlertCircle size={20} className="mt-0.5 shrink-0" />

              <p className="text-sm">
                {errorMessage}
              </p>
            </div>
          )}

          {/* Scan Result */}
          {scannedText && (
            <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-5">

              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle size={21} />

                <h4 className="font-bold">
                  QR Code Scanned Successfully
                </h4>
              </div>

              <p className="mt-3 text-sm font-medium text-slate-600">
                Scanned QR Information:
              </p>

              <div className="mt-2 break-all rounded-lg bg-white p-3 text-sm text-slate-700">
                {scannedText}
              </div>

              <p className="mt-3 text-xs text-orange-700">
                This is only a successful QR scan. Classroom verification
                and lecture check-in will be handled by the backend.
              </p>

            </div>
          )}

          {activeLecture && rotatingQr && (
            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-5">
              <h4 className="font-bold text-blue-900">Live attendance QR active</h4>
              <p className="mt-2 break-all text-sm text-blue-800">{rotatingQr.token}</p>
              <p className="mt-2 text-xs text-blue-700">Rotates every 15 seconds. Students must use their authenticated accounts.</p>
              <button
                type="button"
                onClick={handleEndLecture}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                End lecture
              </button>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}

export default LiveLecture;
