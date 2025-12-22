#!/usr/bin/env python3
import asyncio, aiohttp, time, json, psutil

# === EDIT ME ===
# SSL on the target host is failing verification in this environment, so we
# disable TLS verification in the aiohttp connector below.
API_URL = "https://jsbgwdooqbgq.sealosbja.site/api/transcribe-and-analyze"
MIC_URL = "https://nebulaeu-1352755232.cos.eu-frankfurt.myqcloud.com/audio/1765544896708_38930Nebulastudent1765540927416.webm"       # change to your MIC audio URL
SYSTEM_URL = "https://example.com/system.wav" # change to your SYSTEM audio URL (or same as MIC in offline)
STUDENT_ID = "STU_TEST"
TEACHER_ID = "TCH_TEST"
CONCURRENCY = 1   # simultaneous in-flight calls
TOTAL_CALLS = 2  # total requests to send
# ==============

CPU_SAMPLE_INTERVAL = 1.0  # seconds
# Keep per-request timeout short so the script doesn't appear to hang forever
REQUEST_TIMEOUT = 60       # seconds per request

PAYLOAD = {
    "recording_mode": "online",  # or "offline"
    "student_id": STUDENT_ID,
    "teacher_id": TEACHER_ID,
    "MIC": {"url": MIC_URL},
    "SYSTEM": {"url": SYSTEM_URL},
    "JSON": None
}

async def sampler(stop_event, samples):
    while not stop_event.is_set():
        samples.append({
            "t": time.time(),
            "cpu_percent": psutil.cpu_percent(interval=None),
            "rss_mb": psutil.Process().memory_info().rss / (1024*1024)
        })
        await asyncio.sleep(CPU_SAMPLE_INTERVAL)

async def worker(session, idx, results):
    t0 = time.time()
    print(f"[WORKER {idx}] starting request...")
    try:
        async with session.post(API_URL, json=PAYLOAD, timeout=REQUEST_TIMEOUT) as r:
            text = await r.text()
            results.append({
                "idx": idx,
                "status": r.status,
                "latency_s": time.time() - t0,
                "body": text[:500]
            })
            print(f"[WORKER {idx}] done, status={r.status}, latency={time.time() - t0:.1f}s")
    except Exception as e:
        results.append({
            "idx": idx,
            "status": "error",
            "latency_s": time.time() - t0,
            "err": str(e)
        })
        print(f"[WORKER {idx}] error after {time.time() - t0:.1f}s: {e}")

async def main():
    results, samples = [], []
    stop_event = asyncio.Event()

    connector = aiohttp.TCPConnector(ssl=False)
    async with aiohttp.ClientSession(connector=connector) as session:
        sampler_task = asyncio.create_task(sampler(stop_event, samples))

        sem = asyncio.Semaphore(CONCURRENCY)
        async def bounded(i):
            async with sem:
                await worker(session, i, results)

        tasks = [asyncio.create_task(bounded(i)) for i in range(TOTAL_CALLS)]
        await asyncio.gather(*tasks)
        stop_event.set()
        await sampler_task

    successes = [r for r in results if r.get("status") == 200]
    errors = [r for r in results if r.get("status") != 200]
    print(f"Sent {TOTAL_CALLS}, success {len(successes)}, errors {len(errors)}")
    if successes:
        lats = sorted(r["latency_s"] for r in successes)
        mid = lats[len(lats)//2]
        print(f"Latency s: p50={mid:.1f}, min={min(lats):.1f}, max={max(lats):.1f}")
    if samples:
        cpu = [s["cpu_percent"] for s in samples]
        rss = [s["rss_mb"] for s in samples]
        print(f"CPU% avg={sum(cpu)/len(cpu):.1f} peak={max(cpu):.1f}")
        print(f"RSS MB avg={sum(rss)/len(rss):.1f} peak={max(rss):.1f}")

    # Print error details
    for r in results:
        if r.get("status") != 200:
            print(f"[ERR] idx={r['idx']} status={r.get('status')} "
                  f"err={r.get('err','')} body={r.get('body','')}")

    with open("pressure_results.json", "w") as f:
        json.dump({"results": results, "samples": samples}, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    asyncio.run(main())