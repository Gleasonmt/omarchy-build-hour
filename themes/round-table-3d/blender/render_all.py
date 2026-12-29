# render_all.py: runs the render scripts side by side.
#   python render_all.py draft | final
import subprocess, sys, os, time
here = os.path.dirname(os.path.abspath(__file__))
jobs = {'draft': [['screen.py', 'screen'], ['screen.py', 'sky', 'clouds', 'bits'], ['hall.py', 'draft'], ['exterior.py', 'draft'], ['knight.py', 'ext', 'test'], ['knight.py', 'hall', 'test']],
        'final': [['screen.py'], ['hall.py'], ['exterior.py'], ['knight.py', 'ext'], ['knight.py', 'hall']]}[sys.argv[1]]
limit = 3  # they share one graphics card
t0 = time.time(); run = []; bad = 0
while jobs or run:
    while jobs and len(run) < limit:
        j = jobs.pop(0)
        run.append((j, subprocess.Popen([sys.executable, '-B', *j], cwd=here, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)))
        run[-1][1].log = open('/tmp/rt3d_%s.log' % '_'.join(j).replace('.py', ''), 'w')
        import threading
        p = run[-1][1]
        p.th = threading.Thread(target=lambda p=p: p.log.write(p.stdout.read())); p.th.start()
    for j, p in run[:]:
        if p.poll() is not None:
            p.th.join(); p.log.close(); run.remove((j, p)); bad |= p.returncode
            print(' '.join(j), 'exit', p.returncode, 'at %.0fs' % (time.time() - t0), flush=True)
            if p.returncode: print(open(p.log.name).read()[-1500:])
    time.sleep(.2)
sys.exit(bad)
