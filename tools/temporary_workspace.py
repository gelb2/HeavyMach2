#!/usr/bin/env python3
"""Own and remove only this invocation's temporary files, including on cancellation."""
import argparse
from contextlib import contextmanager
import json
import os
from pathlib import Path
import signal
import subprocess
import tempfile
import threading


@contextmanager
def temporary_workspace(*, dir=None, prefix='hm2-task-'):
    temporary = tempfile.TemporaryDirectory(dir=dir, prefix=prefix)
    path = Path(temporary.name)
    previous = None
    if threading.current_thread() is threading.main_thread():
        previous = signal.getsignal(signal.SIGTERM)
        signal.signal(signal.SIGTERM, lambda number, frame: (_ for _ in ()).throw(SystemExit(128 + number)))
    try:
        yield path
    finally:
        try:
            temporary.cleanup()
            if path.exists() or path.is_symlink():
                raise OSError(f'Temporary workspace remains: {path}')
        finally:
            if previous is not None:
                signal.signal(signal.SIGTERM, previous)


def run(command, *, parent=None, receipt=None):
    child = None
    status = 1
    workspace = None
    try:
        with temporary_workspace(dir=parent) as workspace:
            if receipt and Path(receipt).resolve().is_relative_to(workspace.resolve()):
                raise ValueError('Keep the receipt outside the owned temporary workspace')
            env = dict(os.environ, HM2_TASK_TEMP=str(workspace))
            try:
                child = subprocess.Popen(command, env=env, start_new_session=True)
                status = child.wait()
                if status < 0:
                    status = 128 - status
            finally:
                # Stop writers before removing their owned staging directory.
                if child is not None:
                    try:
                        os.killpg(child.pid, signal.SIGTERM)
                    except ProcessLookupError:
                        pass
                    try:
                        child.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        os.killpg(child.pid, signal.SIGKILL)
                        child.wait()
                    # The leader may already have exited while descendants still run.
                    try:
                        os.killpg(child.pid, signal.SIGKILL)
                    except ProcessLookupError:
                        pass
    except KeyboardInterrupt:
        status = 130
    except SystemExit as error:
        status = int(error.code)
    finally:
        result = {'exitCode': status, 'temporaryPath': str(workspace) if workspace else None,
                  'residue': bool(workspace and (workspace.exists() or workspace.is_symlink()))}
        if receipt:
            Path(receipt).write_text(json.dumps(result, indent=2) + '\n')
    return status


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--temporary-parent', type=Path)
    parser.add_argument('--receipt', type=Path)
    parser.add_argument('command', nargs=argparse.REMAINDER)
    args = parser.parse_args()
    command = args.command[1:] if args.command[:1] == ['--'] else args.command
    if not command:
        parser.error('Provide a command after --')
    raise SystemExit(run(command, parent=args.temporary_parent, receipt=args.receipt))


if __name__ == '__main__':
    main()
