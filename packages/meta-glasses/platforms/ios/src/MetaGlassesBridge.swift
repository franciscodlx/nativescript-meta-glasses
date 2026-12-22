import AVFoundation
import Foundation
import UIKit

/// NativeScript bridge over the shared GlassesController (Meta Wearables DAT).
///
/// The SDK is Swift-only (async, actors), which the NativeScript runtime cannot call. This class
/// is the Objective-C-visible surface: one `call` with JSON in and out and a status callback.
/// JavaScript runs on the main thread, and every callback here is delivered on it.
@objc(NSCMetaGlassesBridge)
@objcMembers
public final class MetaGlassesBridge: NSObject {
  /// `(resultJson, errorCode, errorMessage)`: a result, or a code and a message.
  public typealias Callback = (String?, String?, String?) -> Void

  private var statusListener: ((String) -> Void)?
  private var frameListener: ((String) -> Void)?
  private lazy var controller = GlassesController(
    emit: { [weak self] status in
      guard let json = Self.json(status) else { return }
      self?.statusListener?(json)
    },
    onFrame: { [weak self] frame in
      // Frames are encoded off the main thread; JavaScript runs on the main thread.
      guard let json = Self.json(frame) else { return }
      DispatchQueue.main.async { self?.frameListener?(json) }
    })

  public func setStatusListener(_ listener: ((String) -> Void)?) {
    statusListener = listener
  }

  public func setFrameListener(_ listener: ((String) -> Void)?) {
    frameListener = listener
  }

  /// Meta AI's callback URL (registration and permission). true when it was one.
  public func handleUrl(_ url: String, callback: @escaping (Bool) -> Void) {
    let controller = self.controller
    Task { @MainActor in callback(await controller.handleUrl(url)) }
  }

  public func call(_ method: String, args: String, callback: @escaping Callback) {
    let options = (try? JSONSerialization.jsonObject(with: Data(args.utf8))) as? [String: Any] ?? [:]
    let controller = self.controller
    Task { @MainActor in
      do {
        let result = try await Self.run(method, options, controller)
        callback(result.flatMap(Self.json) ?? "null", nil, nil)
      } catch let error as GlassesError {
        callback(nil, error.code, error.message)
      } catch {
        callback(nil, "UNKNOWN", "\(error)")
      }
    }
  }

  /// Closes camera and session without waiting (app reload or exit).
  public func dispose() {
    let controller = self.controller
    Task { @MainActor in await controller.disconnect() }
  }

  @MainActor
  private static func run(_ method: String, _ options: [String: Any], _ controller: GlassesController) async throws -> [String: Any]? {
    let timeout = TimeInterval((options["timeoutMs"] as? NSNumber)?.intValue ?? 20_000) / 1000
    switch method {
    case "configure": return try await controller.configure()
    case "getStatus": return await controller.snapshot()
    case "register": try await controller.register(); return nil
    case "unregister": try await controller.unregister(); return nil
    case "requestCameraPermission": return ["status": try await controller.requestCameraPermission()]
    case "connect": try await controller.connect(timeout: timeout); return nil
    case "startCamera":
      let config = CameraConfig(
        quality: options["quality"] as? String ?? "medium",
        frameRate: UInt((options["frameRate"] as? NSNumber)?.intValue ?? 15))
      try await controller.startCamera(config, timeout: timeout)
      return nil
    case "capturePhoto":
      return try await controller.capturePhoto(
        maxSide: CGFloat((options["maxSide"] as? NSNumber)?.doubleValue ?? 1024),
        jpegQuality: CGFloat((options["jpegQuality"] as? NSNumber)?.doubleValue ?? 0.7),
        includeBase64: options["includeBase64"] as? Bool ?? false,
        timeout: timeout)
    case "startPreview":
      try await controller.startPreview(
        PreviewConfig(
          fps: (options["fps"] as? NSNumber)?.doubleValue ?? 5,
          maxSide: CGFloat((options["maxSide"] as? NSNumber)?.doubleValue ?? 480),
          jpegQuality: CGFloat((options["jpegQuality"] as? NSNumber)?.doubleValue ?? 0.5),
          includeBase64: options["includeBase64"] as? Bool ?? false),
        timeout: timeout)
      return nil
    case "stopPreview": controller.stopPreview(); return nil
    case "stopCamera": controller.stopCamera(); return nil
    case "disconnect": await controller.disconnect(); return nil
    case "getAudioRoute": return audioRoute()
    case "enableMock": try await controller.enableMock(imageUri: options["imageUri"] as? String ?? ""); return nil
    case "disableMock": await controller.disableMock(); return nil
    default: throw GlassesError("UNKNOWN", "Método desconocido: \(method)")
    }
  }

  private static func audioRoute() -> [String: Any] {
    let route = AVAudioSession.sharedInstance().currentRoute
    let output = route.outputs.first
    let input = route.inputs.first
    let bluetooth: [AVAudioSession.Port] = [.bluetoothHFP, .bluetoothA2DP, .bluetoothLE]
    return [
      "output": output?.portType.rawValue ?? "",
      "outputName": output?.portName ?? "",
      "input": input?.portType.rawValue ?? "",
      "inputName": input?.portName ?? "",
      "bluetooth": output.map { bluetooth.contains($0.portType) } ?? false,
    ]
  }

  private static func json(_ value: [String: Any]) -> String? {
    guard JSONSerialization.isValidJSONObject(value),
          let data = try? JSONSerialization.data(withJSONObject: value) else { return nil }
    return String(data: data, encoding: .utf8)
  }
}
