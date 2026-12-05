import importlib.util
import json
import os
from pathlib import Path
import signal
import subprocess
import sys
import tempfile
import time
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / 'tools/temporary_workspace.py'
spec = importlib.util.spec_from_file_location('temporary_workspace', SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class TemporaryWorkspaceTests(unittest.TestCase):
    def test_success_and_failure_remove_only_owned_files(self):
        for code in (0, 7):
            with self.subTest(code=code), tempfile.TemporaryDirectory() as name:
                root = Path(name)
                parent = root / 'temporary'
                parent.mkdir()
                protected = parent / 'existing-source.txt'
                protected.write_text('keep')
                receipt = root / 'receipt.json'
                child = "import os,pathlib,sys;p=pathlib.Path(os.environ['HM2_TASK_TEMP']);(p/'deployment-copy').write_bytes(b'data');sys.exit(" + str(code) + ')'
                result = subprocess.run([sys.executable, str(SCRIPT), '--temporary-parent', str(parent),
                                         '--receipt', str(receipt), '--', sys.executable, '-c', child], timeout=10)
                self.assertEqual(result.returncode, code)
                self.assertEqual(protected.read_text(), 'keep')
                self.assertEqual(list(parent.iterdir()), [protected])
                self.assertFalse(json.loads(receipt.read_text())['residue'])

    def test_exception_cleans_context(self):
        with tempfile.TemporaryDirectory() as root:
            with self.assertRaisesRegex(ValueError, 'failure'):
                with module.temporary_workspace(dir=root) as path:
                    (path / 'copy').write_text('temporary')
                    raise ValueError('failure')
            self.assertEqual(list(Path(root).iterdir()), [])

    def test_receipt_can_share_parent_without_being_deleted(self):
        with tempfile.TemporaryDirectory() as root:
            receipt = Path(root) / 'receipt.json'
            self.assertEqual(module.run([sys.executable, '-c', 'pass'], parent=root, receipt=receipt), 0)
            self.assertEqual(list(Path(root).iterdir()), [receipt])
            self.assertFalse(json.loads(receipt.read_text())['residue'])

    def test_failed_child_start_also_cleans(self):
        with tempfile.TemporaryDirectory() as root:
            with self.assertRaises(FileNotFoundError):
                module.run(['/no/such/hm2-command'], parent=root)
            self.assertEqual(list(Path(root).iterdir()), [])

    def test_cancellation_cleans_after_stopping_child(self):
        for sig in (signal.SIGINT, signal.SIGTERM):
            with self.subTest(signal=sig), tempfile.TemporaryDirectory() as name:
                root = Path(name)
                ready = root / 'ready'
                receipt = root / 'receipt.json'
                parent = root / 'temporary'
                parent.mkdir()
                child = "import os,pathlib,time;pathlib.Path(" + repr(str(ready)) + ").write_text(os.environ['HM2_TASK_TEMP']);time.sleep(30)"
                process = subprocess.Popen([sys.executable, str(SCRIPT), '--temporary-parent', str(parent),
                                            '--receipt', str(receipt), '--', sys.executable, '-c', child])
                try:
                    deadline = time.monotonic() + 5
                    while not ready.exists() and time.monotonic() < deadline:
                        time.sleep(.02)
                    self.assertTrue(ready.exists())
                    process.send_signal(sig)
                    self.assertEqual(process.wait(timeout=10), 128 + sig)
                    self.assertFalse(Path(ready.read_text()).exists())
                    self.assertFalse(json.loads(receipt.read_text())['residue'])
                finally:
                    if process.poll() is None:
                        process.kill()
                        process.wait()


if __name__ == '__main__':
    unittest.main()
