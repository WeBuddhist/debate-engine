import sys, xml.etree.ElementTree as ET
ns={'n':'http://www.daisy.org/z3986/2005/ncx/'}
t=ET.parse(sys.argv[1])
def walk(np,d):
    for p in np.findall('n:navPoint',ns):
        lab=p.find('n:navLabel/n:text',ns).text.strip().replace('\n',' ')
        src=p.find('n:content',ns).get('src').split('#')[1]
        print('  '*d+lab+'  ['+src+']')
        walk(p,d+1)
walk(t.find('n:navMap',ns),0)
